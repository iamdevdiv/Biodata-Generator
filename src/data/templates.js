/**
 * Templates metadata & default starter configurations.
 * Real template backgrounds are streamed as secure binary buffers via /api/templates/:id/render
 * and drawn directly onto HTML5 canvas.
 */
import { defaultLayout } from './defaultLayout'
export { fetchTemplates, fetchTemplateById, normalizeTemplate } from '../services/templates'

export const TEMPLATES = [
  {
    id: 'template-1',
    sourceId: 'template-1',
    name: 'Royal Maroon',
    description: 'Traditional maroon design with gold borders — perfect for Hindu ceremonies',
    isPremium: false,
    price: 0,
    tags: ['traditional', 'hindu', 'maroon'],
    layout: {
      godName: { top: 3.5, left: 10, width: 80, fontSize: 0.85, color: '#C8A951', align: 'center', bold: true },
      godIcon: { top: 7.5, left: 45, width: 10, height: 6.5 },
      photo:   { top: 7.5, left: 68, width: 24, height: 18 },
      name:    { top: 15.5, left: 10, width: 80, fontSize: 1.25, color: '#C8A951', align: 'center', bold: true },
      fields:  { top: 22, left: 7, width: 86, lineH: 2.8, labelColor: '#C8A951', valueColor: '#F1EFE7', fontSize: 0.72 }
    },
  },
  {
    id: 'template-2',
    sourceId: 'template-2',
    name: 'Navy Elegance',
    description: 'Deep navy blue with floral patterns — sophisticated and modern',
    isPremium: false,
    price: 0,
    tags: ['modern', 'navy', 'floral'],
    layout: {
      godName: { top: 3.5, left: 10, width: 80, fontSize: 0.85, color: '#7DD3FC', align: 'center', bold: true },
      godIcon: { top: 7.5, left: 45, width: 10, height: 6.5 },
      photo:   { top: 7.5, left: 68, width: 24, height: 18 },
      name:    { top: 15.5, left: 10, width: 80, fontSize: 1.25, color: '#7DD3FC', align: 'center', bold: true },
      fields:  { top: 22, left: 7, width: 86, lineH: 2.8, labelColor: '#7DD3FC', valueColor: '#F1EFE7', fontSize: 0.72 }
    },
  },
  {
    id: 'template-3',
    sourceId: 'template-3',
    name: 'Golden Heritage',
    description: 'Classic golden design with intricate patterns — timeless elegance',
    isPremium: true,
    price: 99,
    tags: ['premium', 'gold', 'classic'],
    layout: {
      godName: { top: 3.5, left: 10, width: 80, fontSize: 0.85, color: '#7B1B1B', align: 'center', bold: true },
      godIcon: { top: 7.5, left: 45, width: 10, height: 6.5 },
      photo:   { top: 7.5, left: 68, width: 24, height: 18 },
      name:    { top: 15.5, left: 10, width: 80, fontSize: 1.25, color: '#7B1B1B', align: 'center', bold: true },
      fields:  { top: 22, left: 7, width: 86, lineH: 2.8, labelColor: '#7B1B1B', valueColor: '#2C1414', fontSize: 0.72 }
    },
  },
  {
    id: 'template-4',
    sourceId: 'template-4',
    name: 'Floral Cream',
    description: 'Light cream with delicate floral borders — soft and graceful',
    isPremium: false,
    price: 0,
    tags: ['light', 'floral', 'cream'],
    layout: {
      godName: { top: 3.5, left: 10, width: 80, fontSize: 0.85, color: '#8B2020', align: 'center', bold: true },
      godIcon: { top: 7.5, left: 45, width: 10, height: 6.5 },
      photo:   { top: 7.5, left: 68, width: 24, height: 18 },
      name:    { top: 15.5, left: 10, width: 80, fontSize: 1.25, color: '#8B2020', align: 'center', bold: true },
      fields:  { top: 22, left: 7, width: 86, lineH: 2.8, labelColor: '#8B2020', valueColor: '#2C1414', fontSize: 0.72 }
    },
  },
  {
    id: 'template-5',
    sourceId: 'template-5',
    name: 'Mandala Bloom',
    description: 'Stunning mandala artwork with vibrant colors — artistic & eye-catching',
    isPremium: true,
    price: 149,
    tags: ['premium', 'mandala', 'vibrant'],
    layout: {
      godName: { top: 3.5, left: 10, width: 80, fontSize: 0.85, color: '#C8A951', align: 'center', bold: true },
      godIcon: { top: 7.5, left: 45, width: 10, height: 6.5 },
      photo:   { top: 7.5, left: 68, width: 24, height: 18 },
      name:    { top: 15.5, left: 10, width: 80, fontSize: 1.25, color: '#C8A951', align: 'center', bold: true },
      fields:  { top: 22, left: 7, width: 86, lineH: 2.8, labelColor: '#C8A951', valueColor: '#F1EFE7', fontSize: 0.72 }
    },
  },
]

export const getTemplateById = (id) => {
  if (!id) return TEMPLATES[0]
  return TEMPLATES.find((t) => t.id === id || t.sourceId === id || t._id === id) || null
}
