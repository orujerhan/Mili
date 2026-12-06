import defaultScene from '../assets/winter-scene.svg'

/**
 * Drop assets/winter_background.png (flat art, transparent, ~800x1300) into the
 * project and it replaces the built-in backdrop in winter mode. Like the mascot
 * sprites it is picked up at build time, so restart the dev server after adding it.
 */
const discovered = import.meta.glob('../../../../assets/winter_background.png', {
  eager: true,
  query: '?url',
  import: 'default'
}) as Record<string, string>

export const winterBackground: string = Object.values(discovered)[0] ?? defaultScene
