import { ref } from 'vue'
import { expect, it } from 'vitest'
import { useDuplicateGameNames } from '../app/features/game-topup/services/game-name-index'

it('refreshes ambiguous game labels after a catalog or game title changes', () => {
  const source = ref<{ name: string }[]>()
  const duplicate = useDuplicateGameNames(source)
  expect(duplicate('Arena')).toBe(false)
  source.value = [{ name: 'Arena' }, { name: ' arena ' }, { name: 'สนาม' }]
  expect(duplicate(' ARENA ')).toBe(true)
  expect(duplicate('สนาม')).toBe(false)
  source.value[1]!.name = 'สนาม'
  expect(duplicate('Arena')).toBe(false)
  expect(duplicate('สนาม')).toBe(true)
  source.value = []
  expect(duplicate('สนาม')).toBe(false)
})
