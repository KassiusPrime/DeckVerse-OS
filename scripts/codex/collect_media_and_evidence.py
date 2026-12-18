#!/usr/bin/env python3
"""Coleta local em quarentena a partir de páginas MediaWiki explicitamente escolhidas.

Sem --online usa somente cache válido. Nunca consulta ou escreve Supabase. Identidade,
continuidade, direitos de uso e conteúdo exigem revisão; não faz busca por nome.
"""
import argparse
import hashlib
import html
import re
import io
import ipaddress
import json
import os
import random
import socket
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

try:
    from PIL import Image
except ImportError:
    Image=None

MAX_BYTES=12*1024*1024
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None


def atomic(path,obj):
    path.parent.mkdir(parents=True,exist_ok=True)
    fd,tmp=tempfile.mkstemp(dir=path.parent,prefix='.tmp-')
    try:
        with os.fdopen(fd,'w',encoding='utf8') as f:json.dump(obj,f,ensure_ascii=False,indent=2);f.write('\n');f.flush();os.fsync(f.fileno())
        os.replace(tmp,path)
    finally:
        if os.path.exists(tmp):os.unlink(tmp)


def safe_url(url,hosts,resolve=True):
    u=urllib.parse.urlsplit(url)
    if u.scheme!='https' or not u.hostname or u.username or u.password or u.hostname.lower() not in hosts or u.port not in (None,443) or u.fragment:raise ValueError('URL fora dos hosts HTTPS autorizados')
    if resolve:
        for result in socket.getaddrinfo(u.hostname,443,type=socket.SOCK_STREAM):
            if not ipaddress.ip_address(result[4][0]).is_global:raise ValueError('endereço não público')
    return u


class Fetcher:
    def __init__(self,cache,hosts,ttl,rate,online):
        self.cache=cache;self.hosts=hosts;self.ttl=ttl;self.rate=rate;self.online=online;self.last=0
    def get(self,url):
        safe_url(url,self.hosts,resolve=False)
        k=hashlib.sha256(url.encode()).hexdigest(); meta=self.cache/(k+'.json'); blob=self.cache/(k+'.bin')
        if meta.exists() and blob.exists():
            m=json.loads(meta.read_text());data=blob.read_bytes()
            if time.time()-m['time']<=self.ttl and hashlib.sha256(data).hexdigest()==m['sha256']:return data,m['mime']
        if not self.online:raise ValueError('sem cache válido (offline)')
        safe_url(url,self.hosts)
        opener=urllib.request.build_opener(NoRedirect)
        for attempt in range(3):
            wait=self.rate-(time.monotonic()-self.last)
            if wait>0:time.sleep(wait)
            self.last=time.monotonic()
            try:
                req=urllib.request.Request(url,headers={'User-Agent':'DeckVerseCodexResearch/1.0 (manual review)'})
                with opener.open(req,timeout=25) as resp:
                    data=resp.read(MAX_BYTES+1); mime=resp.headers.get_content_type()
                if len(data)>MAX_BYTES:raise ValueError('resposta excede limite')
                self.cache.mkdir(parents=True,exist_ok=True)
                fd,tmp=tempfile.mkstemp(dir=self.cache,prefix='.blob-')
                try:
                    with os.fdopen(fd,'wb') as f:f.write(data);f.flush();os.fsync(f.fileno())
                    os.replace(tmp,blob)
                finally:
                    if os.path.exists(tmp):os.unlink(tmp)
                atomic(meta,{'time':time.time(),'sha256':hashlib.sha256(data).hexdigest(),'mime':mime});return data,mime
            except urllib.error.HTTPError as e:
                if e.code not in (408,429,500,502,503,504) or attempt==2:raise ValueError(f'HTTP {e.code}') from None
                retry=e.headers.get('Retry-After','')
                delay=float(retry) if retry.isdigit() else 2**attempt+random.random()
                if delay>300:raise ValueError('Retry-After acima do limite')
                time.sleep(delay)
            except (urllib.error.URLError,TimeoutError) as e:
                if attempt==2:raise ValueError('erro de rede') from None
                time.sleep(2**attempt+random.random())
        raise ValueError('tentativas esgotadas')


def image_info(data,mime,min_width=300,min_height=300,min_ratio=.35,max_ratio=2.5):
    if Image is None:raise ValueError('Pillow não instalado')
    if mime not in ('image/jpeg','image/png','image/webp'):raise ValueError('MIME não permitido')
    try:
        with Image.open(io.BytesIO(data)) as im:
            fmt=im.format;w,h=im.size;im.verify()
        if {'JPEG':'image/jpeg','PNG':'image/png','WEBP':'image/webp'}.get(fmt)!=mime:raise ValueError('MIME e conteúdo divergem')
        if w<min_width or h<min_height or not min_ratio<=w/h<=max_ratio:raise ValueError('dimensões/proporção inválidas')
        return {'sha256':hashlib.sha256(data).hexdigest(),'mime':mime,'width':w,'height':h}
    except (OSError,Image.DecompressionBombError,ZeroDivisionError) as e:raise ValueError('imagem inválida') from None


def collect_mediawiki(item,fetcher,root,hashes):
    for k in ('key','collection','name','type','continuity_scope','api_url','page_title'):
        if not isinstance(item.get(k),str) or not item[k].strip():raise ValueError(f'{k} obrigatório')
    if item['type'] not in ('COVER','CHARACTER','BOSS','ITEM','FORM'):raise ValueError('tipo inválido')
    api=item['api_url'];u=safe_url(api,fetcher.hosts,resolve=False)
    if u.query:raise ValueError('API URL não deve conter query ou segredo')
    params={'action':'query','format':'json','formatversion':'2','prop':'extracts|pageimages|pageprops|info','inprop':'url','exintro':'1','explaintext':'1','piprop':'original','titles':item['page_title']}
    raw,mime=fetcher.get(api+'?'+urllib.parse.urlencode(params))
    if mime not in ('application/json','text/json'):raise ValueError('API não retornou JSON')
    try:pages=json.loads(raw)['query']['pages']
    except (KeyError,ValueError,TypeError):raise ValueError('resposta API inválida') from None
    if len(pages)!=1 or pages[0].get('missing') or pages[0].get('pageprops',{}).get('disambiguation') is not None or pages[0].get('title','').casefold()!=item['page_title'].replace('_',' ').casefold():raise ValueError('página ambígua, redirecionada ou ausente')
    page=pages[0];excerpt=page.get('extract','').strip()
    if not excerpt:raise ValueError('fonte sem trecho')
    evidence_url=page.get('fullurl')
    if not isinstance(evidence_url,str):raise ValueError('página sem URL canônica verificável')
    if safe_url(evidence_url,fetcher.hosts,resolve=False).query:raise ValueError('URL da evidência contém query')
    job={k:item[k] for k in ('key','collection','name','type','continuity_scope')};job['evidence']=[{'url':evidence_url,'excerpt':excerpt[:1800]}]
    result={'job':job,'review_required':True,'continuity_unverified':True,'image_status':'não solicitada'}
    if item.get('needs_image') is True:
        url=page.get('original',{}).get('source')
        if not isinstance(url,str):raise ValueError('página sem imagem original')
        if safe_url(url,fetcher.hosts,resolve=False).query:raise ValueError('URL da imagem contém query')
        data,mime=fetcher.get(url);info=image_info(data,mime);key=(item['collection'],info['sha256'])
        if key in hashes and hashes[key]!=item['key']:raise ValueError('imagem duplicada na coleção')
        hashes[key]=item['key'];images=root/'images';images.mkdir(parents=True,exist_ok=True)
        dest=images/(info['sha256']+{'image/jpeg':'.jpg','image/png':'.png','image/webp':'.webp'}[mime])
        if not dest.exists():
            with dest.open('xb') as f:f.write(data);f.flush();os.fsync(f.fileno())
        result.update(image_status='quarentena',image={**info,'source_url':url,'file':str(dest),'rights_status':'não verificado'})
    return result


def _text(value):
    if not isinstance(value,str): return ''
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]*>', ' ', value))).strip()


def _get_json(fetcher,url):
    raw,mime=fetcher.get(url)
    if mime not in ('application/json','text/json'): raise ValueError('API não retornou JSON')
    try: return json.loads(raw)
    except (ValueError,TypeError): raise ValueError('resposta JSON inválida') from None


def _id(source):
    value=source.get('id')
    if not isinstance(value,(str,int)) or isinstance(value,bool) or not str(value).isdigit(): raise ValueError('ID numérico explícito obrigatório')
    return str(value)


def _key(name):
    value=os.environ.get(name)
    if not value: raise ValueError('credencial do provedor ausente')
    return value


def provider_record(source,fetcher):
    """Fetch explicit provider ID only; output never contains API credentials."""
    provider=source.get('provider'); id_=_id(source); kind=source.get('kind')
    if provider=='jikan':
        if kind not in ('anime','manga'): raise ValueError('Jikan requer anime ou manga')
        obj=_get_json(fetcher,f'https://api.jikan.moe/v4/{kind}/{id_}/full')['data']
        return obj.get('url'), _text(obj.get('synopsis')), obj.get('images',{}).get('jpg',{}).get('large_image_url')
    if provider=='anilist':
        if kind not in ('ANIME','MANGA'): raise ValueError('AniList requer ANIME ou MANGA')
        query='query($id:Int,$type:MediaType){Media(id:$id,type:$type){siteUrl description(asHtml:false) coverImage{extraLarge large}}}'
        params=urllib.parse.urlencode({'query':query,'variables':json.dumps({'id':int(id_),'type':kind},separators=(',',':'))})
        obj=_get_json(fetcher,'https://graphql.anilist.co/?'+params)['data']['Media']
        return obj.get('siteUrl'),_text(obj.get('description')),obj.get('coverImage',{}).get('extraLarge') or obj.get('coverImage',{}).get('large')
    if provider=='rawg':
        query=urllib.parse.urlencode({'key':_key('RAWG_API_KEY')})
        obj=_get_json(fetcher,f'https://api.rawg.io/api/games/{id_}?'+query)
        slug=obj.get('slug','')
        if not re.fullmatch(r'[a-z0-9-]+',slug):raise ValueError('slug RAWG inválido')
        return 'https://rawg.io/games/'+slug,_text(obj.get('description_raw')),obj.get('background_image')
    if provider=='tmdb':
        if kind not in ('movie','tv'):raise ValueError('TMDB requer movie ou tv')
        query=urllib.parse.urlencode({'api_key':_key('TMDB_API_KEY'),'language':'pt-BR'})
        obj=_get_json(fetcher,f'https://api.themoviedb.org/3/{kind}/{id_}?'+query)
        path=obj.get('poster_path');image='https://image.tmdb.org/t/p/original'+path if isinstance(path,str) and re.fullmatch(r'/[A-Za-z0-9_.-]+',path) else None
        return f'https://www.themoviedb.org/{kind}/{id_}',_text(obj.get('overview')),image
    if provider=='superheroapi':
        token=_key('SUPERHERO_API_KEY')
        if not re.fullmatch(r'[A-Za-z0-9_-]+',token):raise ValueError('credencial SuperHeroAPI inválida')
        obj=_get_json(fetcher,f'https://superheroapi.com/api/{token}/{id_}')
        if obj.get('response')!='success' or str(obj.get('id'))!=id_:raise ValueError('SuperHeroAPI sem resultado exato')
        biography=obj.get('biography') or {}
        if not isinstance(biography,dict):raise ValueError('biografia inválida')
        fields=[('Nome',obj.get('name')),('Nome completo',biography.get('full-name')),('Editora',biography.get('publisher')),('Primeira aparição',biography.get('first-appearance'))]
        parts=[f'{label}: {_text(value)}' for label,value in fields if _text(value) not in ('','-','null')]
        if len(parts)<2:raise ValueError('resposta sem dados biográficos suficientes')
        image=obj.get('image') or {}
        if not isinstance(image,dict):raise ValueError('imagem inválida')
        # A API incorpora o token na URL individual. Jamais armazenar ou divulgar
        # essa URL; a homepage identifica apenas o provedor, não prova o cânone.
        public_url=source.get('public_url')
        if not isinstance(public_url,str) or not public_url:raise ValueError('SuperHeroAPI exige public_url verificável sem chave')
        return public_url, '; '.join(parts)+'.', image.get('url')
    if provider=='comicvine':
        if kind not in ('character','volume','issue'):raise ValueError('ComicVine requer character, volume ou issue')
        query=urllib.parse.urlencode({'api_key':_key('COMICVINE_API_KEY'),'format':'json'})
        resource={'character':'4005','volume':'4050','issue':'4000'}[kind]
        obj=_get_json(fetcher,f'https://comicvine.gamespot.com/api/{kind}/{resource}-{id_}/?'+query)['results']
        return obj.get('site_detail_url'),_text(obj.get('deck') or obj.get('description')),obj.get('image',{}).get('original_url')
    raise ValueError('provedor não implementado')


def collect_provider(item,source,fetcher,root,hashes):
    for k in ('key','collection','name','type','continuity_scope'):
        if not isinstance(item.get(k),str) or not item[k].strip():raise ValueError(f'{k} obrigatório')
    if item['type'] not in ('COVER','CHARACTER','BOSS','ITEM','FORM'):raise ValueError('tipo inválido')
    try:url,excerpt,image=provider_record(source,fetcher)
    except (KeyError,TypeError,IndexError):raise ValueError('resposta incompleta do provedor') from None
    if not isinstance(url,str) or not excerpt:raise ValueError('fonte sem URL ou trecho')
    if safe_url(url,fetcher.hosts,resolve=False).query:raise ValueError('URL da evidência contém query')
    job={k:item[k] for k in ('key','collection','name','type','continuity_scope')};job['evidence']=[{'url':url,'excerpt':excerpt[:1800]}]
    result={'job':job,'review_required':True,'continuity_unverified':True,'image_status':'não solicitada','provider':source['provider']}
    if source['provider']=='superheroapi':result['evidence_warning']='A URL pública foi fornecida pelo operador e não foi verificada contra a resposta da API.'
    if item.get('needs_image') is True:
        if not isinstance(image,str):raise ValueError('fonte sem imagem')
        if safe_url(image,fetcher.hosts,resolve=False).query:raise ValueError('URL da imagem contém query')
        data,mime=fetcher.get(image);info=image_info(data,mime);key=(item['collection'],info['sha256'])
        if key in hashes and hashes[key]!=item['key']:raise ValueError('imagem duplicada na coleção')
        hashes[key]=item['key'];images=root/'images';images.mkdir(parents=True,exist_ok=True)
        dest=images/(info['sha256']+{'image/jpeg':'.jpg','image/png':'.png','image/webp':'.webp'}[mime])
        if not dest.exists():
            with dest.open('xb') as f:f.write(data);f.flush();os.fsync(f.fileno())
        result.update(image_status='quarentena',image={**info,'source_url':image,'file':str(dest),'rights_status':'não verificado'})
    return result


def collect_one(item,fetcher,root,hashes):
    sources=item.get('sources')
    if sources is None:return collect_mediawiki(item,fetcher,root,hashes)
    if not isinstance(sources,list) or not sources or not all(isinstance(x,dict) for x in sources):raise ValueError('sources inválido')
    failures=[]
    for source in sources:
        try:
            if source.get('provider')=='mediawiki':return collect_mediawiki({**item,**{k:source[k] for k in ('api_url','page_title') if k in source}},fetcher,root,hashes)
            return collect_provider(item,source,fetcher,root,hashes)
        except (ValueError, OSError) as exc:failures.append(str(source.get('provider','?'))+': '+str(exc))
    raise ValueError('; '.join(failures))


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--manifest',type=Path,required=True);p.add_argument('--workdir',type=Path,required=True);p.add_argument('--allow-host',action='append',required=True);p.add_argument('--online',action='store_true');p.add_argument('--resume',action='store_true');p.add_argument('--ttl',type=int,default=86400);p.add_argument('--rate',type=float,default=1.0);a=p.parse_args()
    try:
        if a.ttl<0 or a.rate<0:raise ValueError('TTL/rate inválido')
        raw=a.manifest.read_bytes();items=json.loads(raw);digest=hashlib.sha256(raw).hexdigest()
        if not isinstance(items,list):raise ValueError('manifesto deve ser lista')
        keys=[x.get('key') for x in items if isinstance(x,dict)]
        if len(keys)!=len(items) or not all(isinstance(k,str) and k for k in keys) or len(set(keys))!=len(keys):raise ValueError('keys inválidas ou duplicadas')
        state_path=a.workdir/'checkpoint.json'
        if state_path.exists():
            if not a.resume:raise ValueError('checkpoint existe; use --resume')
            state=json.loads(state_path.read_text());
            if state.get('manifest_sha256')!=digest:raise ValueError('manifesto mudou; use novo workdir')
        else:state={'manifest_sha256':digest,'items':{}}
        hosts={h.lower() for h in a.allow_host};fetcher=Fetcher(a.workdir/'cache',hosts,a.ttl,a.rate,a.online);hashes={}
        for key,value in state['items'].items():
            if value.get('status')=='ok' and value['result'].get('image'):
                hashes[(value['result']['job']['collection'],value['result']['image']['sha256'])]=key
        for item in items:
            key=item['key']
            if state['items'].get(key,{}).get('status')=='ok':continue
            try:state['items'][key]={'status':'ok','result':collect_one(item,fetcher,a.workdir,hashes)}
            except (ValueError,OSError) as exc:state['items'][key]={'status':'quarentena','reason':str(exc)}
            atomic(state_path,state)
            atomic(a.workdir/'jobs.json',[x['result']['job'] for x in state['items'].values() if x['status']=='ok'])
        errors=sum(x['status']!='ok' for x in state['items'].values());print(json.dumps({'total':len(items),'quarentena':errors,'jobs':len(items)-errors}));return 1 if errors else 0
    except (OSError,ValueError,KeyError,TypeError) as exc:print('Erro:',str(exc),file=sys.stderr);return 2
if __name__=='__main__':sys.exit(main())
