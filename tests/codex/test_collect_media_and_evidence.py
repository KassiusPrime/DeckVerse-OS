import io
import json
import sys
import tempfile
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'scripts/codex'))
import collect_media_and_evidence as m

@unittest.skipIf(m.Image is None,'instalar scripts/codex/requirements-media.txt')
class MediaTests(unittest.TestCase):
    def png(self,w=400,h=500):
        b=io.BytesIO();m.Image.new('RGB',(w,h),'red').save(b,format='PNG');return b.getvalue()
    def test_image_dimensions_and_mime(self):
        img=self.png();self.assertEqual(m.image_info(img,'image/png')['width'],400)
        with self.assertRaises(ValueError):m.image_info(img,'image/jpeg')
        with self.assertRaises(ValueError):m.image_info(self.png(20,20),'image/png')
    def test_disambiguation_and_duplicate(self):
        img=self.png()
        class Fake:
            hosts={'example.org','img.example.org'}
            ambiguous=False
            def get(self,url):
                if 'action=query' in url:
                    page={'title':'Hero','extract':'Texto verificável.','fullurl':'https://example.org/wiki/Hero','original':{'source':'https://img.example.org/image.png'}}
                    if self.ambiguous:page['pageprops']={'disambiguation':''}
                    return json.dumps({'query':{'pages':[page]}}).encode(),'application/json'
                return img,'image/png'
        item={'key':'card:a','collection':'COL-A','name':'Hero','type':'CHARACTER','continuity_scope':'main','api_url':'https://example.org/api.php','page_title':'Hero','needs_image':True}
        with tempfile.TemporaryDirectory() as d:
            hashes={};f=Fake();out=m.collect_one(item,f,Path(d),hashes);self.assertEqual(out['image_status'],'quarentena')
            with self.assertRaises(ValueError):m.collect_one({**item,'key':'card:b'},f,Path(d),hashes)
            f.ambiguous=True
            with self.assertRaises(ValueError):m.collect_one(item,f,Path(d),{})
    def test_safe_url(self):
        with self.assertRaises(ValueError):m.safe_url('https://user:pass@example.org/path',{'example.org'},False)
        with self.assertRaises(ValueError):m.safe_url('https://localhost/path',{'example.org'},False)

class ProviderTests(unittest.TestCase):
    def test_all_supported_providers_and_fallback(self):
        from unittest.mock import patch
        class Fake:
            hosts={'api.jikan.moe','myanimelist.net','graphql.anilist.co','anilist.co','api.rawg.io','rawg.io','api.themoviedb.org','www.themoviedb.org','comicvine.gamespot.com','example.org'}
            def get(self,url):
                if 'api.jikan.moe' in url: data={'data':{'url':'https://myanimelist.net/anime/1','synopsis':'Uma história.','images':{}}}
                elif 'graphql.anilist.co' in url:data={'data':{'Media':{'siteUrl':'https://anilist.co/anime/1','description':'<p>História.</p>','coverImage':{}}}}
                elif 'api.rawg.io' in url:data={'slug':'game-one','description_raw':'Um jogo.'}
                elif 'api.themoviedb.org' in url:data={'overview':'Um filme.','poster_path':None}
                elif '/api/character/' in url:data={'results':{'site_detail_url':'https://comicvine.gamespot.com/character/1/','deck':'Herói de quadrinhos.','image':{}}}
                elif 'example.org/api.php' in url:data={'query':{'pages':[{'title':'Hero','extract':'Fonte.','fullurl':'https://example.org/wiki/Hero'}]}}
                else:raise ValueError('indisponível')
                return json.dumps(data).encode(),'application/json'
        fetcher=Fake()
        item={'key':'card:1','collection':'C','name':'Hero','type':'CHARACTER','continuity_scope':'main','needs_image':False}
        cases=[{'provider':'jikan','id':1,'kind':'anime'},{'provider':'anilist','id':1,'kind':'ANIME'},{'provider':'rawg','id':1},{'provider':'tmdb','id':1,'kind':'movie'},{'provider':'comicvine','id':1,'kind':'character'}]
        with tempfile.TemporaryDirectory() as d,patch.dict('os.environ',{'RAWG_API_KEY':'segredo','TMDB_API_KEY':'segredo','COMICVINE_API_KEY':'segredo'}):
            for source in cases:
                result=m.collect_one({**item,'sources':[source]},fetcher,Path(d),{})
                self.assertTrue(result['job']['evidence'][0]['url'].startswith('https://'));self.assertNotIn('segredo',json.dumps(result))
            fallback=m.collect_one({**item,'sources':[{'provider':'unknown','id':'1'},{'provider':'mediawiki','api_url':'https://example.org/api.php','page_title':'Hero'}]},fetcher,Path(d),{})
            self.assertEqual(fallback['job']['evidence'][0]['excerpt'],'Fonte.')

    def test_superheroapi_and_mediawiki_fallback_without_secret_leaks(self):
        from unittest.mock import patch
        class Fake:
            hosts={'superheroapi.com','example.org'}
            fail=False
            def get(self,url):
                if url.startswith('https://superheroapi.com/api/'):
                    if self.fail:raise ValueError('HTTP 503')
                    return json.dumps({'response':'success','id':'42','name':'Hero','biography':{'full-name':'Hero Example','publisher':'Publisher'},'image':{}}).encode(),'application/json'
                return json.dumps({'query':{'pages':[{'title':'Hero','extract':'Um trecho.','fullurl':'https://example.org/wiki/Hero'}]}}).encode(),'application/json'
        item={'key':'card:1','collection':'C','name':'Hero','type':'CHARACTER','continuity_scope':'main','sources':[{'provider':'superheroapi','id':42,'public_url':'https://example.org/wiki/Hero'},{'provider':'mediawiki','api_url':'https://example.org/api.php','page_title':'Hero'}]}
        with tempfile.TemporaryDirectory() as d,patch.dict('os.environ',{'SUPERHERO_API_KEY':'secret_123'}):
            f=Fake();out=m.collect_one(item,f,Path(d),{});self.assertEqual(out['provider'],'superheroapi');self.assertNotIn('secret_123',json.dumps(out));self.assertEqual(out['job']['evidence'][0]['url'],'https://example.org/wiki/Hero')
            f.fail=True;out=m.collect_one(item,f,Path(d),{});self.assertEqual(out['job']['evidence'][0]['url'],'https://example.org/wiki/Hero')

    @unittest.skipIf(m.Image is None,'Pillow ausente')
    def test_superheroapi_image_verified_in_quarantine(self):
        from unittest.mock import patch
        buf=io.BytesIO();m.Image.new('RGB',(400,500),'blue').save(buf,format='PNG')
        class Fake:
            hosts={'superheroapi.com','example.org','img.example.org'}
            def get(self,url):
                if url.startswith('https://img.example.org/'):return buf.getvalue(),'image/png'
                return json.dumps({'response':'success','id':'42','name':'Hero','biography':{'publisher':'Publisher'},'image':{'url':'https://img.example.org/a.png'}}).encode(),'application/json'
        item={'key':'card:1','collection':'C','name':'Hero','type':'CHARACTER','continuity_scope':'main','needs_image':True,'sources':[{'provider':'superheroapi','id':'42','public_url':'https://example.org/wiki/Hero'}]}
        with tempfile.TemporaryDirectory() as d,patch.dict('os.environ',{'SUPERHERO_API_KEY':'secret'}):
            out=m.collect_one(item,Fake(),Path(d),{});self.assertEqual(out['image_status'],'quarentena');self.assertIn('sha256',out['image']);self.assertTrue(Path(out['image']['file']).is_file())
