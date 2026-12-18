import { permanentlyDeleteAcervoEntry as deleteEntry } from '../acervoService.js';
export default async function permanentlyDeleteAcervoEntry({ scope, id }) {
  return deleteEntry(scope, id);
}
