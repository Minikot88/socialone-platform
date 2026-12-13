import { createApplication, storefrontLocation } from './app-factory'
import type { PublicData } from './public-data'
import './styles.css'
import './pwa.css'
// The public and admin catalog share this CSS. Include it in initial styles so
// the SSR summary has its grid and padding before Vue hydrates.
import './social-catalog.css'
import 'vue-sonner/style.css'
import { registerSocialOnePwa } from './services/pwa-registration'
const element = document.getElementById('__PUBLIC_DATA__')
const snapshot = element ? JSON.parse(element.textContent || '{}') as PublicData : undefined
const browserLocation = location.pathname + location.search + location.hash
const url = storefrontLocation(browserLocation)
const { app } = await createApplication(url, snapshot, false, browserLocation)
app.mount('#app')
void registerSocialOnePwa()
