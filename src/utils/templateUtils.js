import { API } from '../config/api'

/**
 * Returns the secure streaming endpoint for a given template.
 * No raw .png static file URLs are ever returned or exposed in DOM.
 */
export function getTemplateImageUrl(tmpl) {
  if (!tmpl) return `${API}/templates/template-1/render`
  const targetId = tmpl._id || tmpl.id || tmpl.sourceId || 'template-1'
  return `${API}/templates/${targetId}/render`
}
