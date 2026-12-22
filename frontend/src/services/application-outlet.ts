import { inject, type Component, type InjectionKey } from 'vue'
import { RouterView } from 'vue-router'
export const ApplicationOutletKey: InjectionKey<Component> = Symbol('application-outlet')
export const useApplicationOutlet = () => inject(ApplicationOutletKey, RouterView)
