import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import { createV49MockRepositories } from './mock-repositories'

export const useV49MockStore = defineStore('socialone-v49-mock', () => {
  const repositories = shallowRef(createV49MockRepositories())
  const revision = shallowRef(0)

  function reset() {
    repositories.value = createV49MockRepositories()
    revision.value += 1
  }

  return { repositories, revision, reset }
})
