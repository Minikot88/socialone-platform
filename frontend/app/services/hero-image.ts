import { inject, type Component, type InjectionKey } from 'vue'
export const HeroImageKey: InjectionKey<Component | string> = Symbol('hero-image')
export const useHeroImage = () => inject(HeroImageKey, 'img')
