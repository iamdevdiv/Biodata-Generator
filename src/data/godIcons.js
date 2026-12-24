/**
 * God icon categories and their icons.
 * Icons are served from /god-icons/.
 * If an icon fails to load, a styled placeholder is shown.
 */

export const GOD_ICON_CATEGORIES = [
  {
    id: 'hindu',
    label: 'Hindu',
    color: '#FF6B35',
    icons: Array.from({ length: 32 }, (_, i) => ({
      id: `h-${i + 1}`,
      src: `/god-icons/h-god-icon-${i + 1}.png`,
      alt: `Hindu Deity ${i + 1}`,
    })),
  },
  {
    id: 'muslim',
    label: 'Muslim',
    color: '#10B981',
    icons: Array.from({ length: 4 }, (_, i) => ({
      id: `m-${i + 1}`,
      src: `/god-icons/m-god-icon-${i + 1}.png`,
      alt: `Islamic Symbol ${i + 1}`,
    })),
  },
  {
    id: 'buddhist',
    label: 'Buddhist',
    color: '#F59E0B',
    icons: Array.from({ length: 12 }, (_, i) => ({
      id: `b-${i + 1}`,
      src: `/god-icons/b-god-icon-${i + 1}.png`,
      alt: `Buddhist Symbol ${i + 1}`,
    })),
  },
  {
    id: 'christian',
    label: 'Christian',
    color: '#3B82F6',
    icons: Array.from({ length: 3 }, (_, i) => ({
      id: `c-${i + 1}`,
      src: `/god-icons/c-god-icon-${i + 1}.png`,
      alt: `Christian Symbol ${i + 1}`,
    })),
  },
  {
    id: 'jain',
    label: 'Jain',
    color: '#8B5CF6',
    icons: Array.from({ length: 3 }, (_, i) => ({
      id: `j-${i + 1}`,
      src: `/god-icons/j-god-icon-${i + 1}.png`,
      alt: `Jain Symbol ${i + 1}`,
    })),
  },
  {
    id: 'sikh',
    label: 'Sikh',
    color: '#6B7280',
    icons: Array.from({ length: 3 }, (_, i) => ({
      id: `s-${i + 1}`,
      src: `/god-icons/s-god-icon-${i + 1}.png`,
      alt: `Sikh Symbol ${i + 1}`,
    })),
  },
]

export const DEFAULT_GOD_ICON = '/god-icons/god-icon-3-1.png'
