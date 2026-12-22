import { useV49MockStore } from '../../v49/mock-store'

// Utility endpoints are not present in the current API. Replace this adapter
// with an HTTP implementation when those endpoints become available.
export function useUtilityRepository() {
  return useV49MockStore().repositories
}
