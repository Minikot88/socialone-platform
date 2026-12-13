import { renderToString } from '@vue/server-renderer'
import { createApplication } from './app-factory'
import type { PublicData } from './public-data'
export { businessMeta } from './services/business-content'
export async function render(url: string, snapshot?: PublicData, context: { modules?: Set<string> } = {}) {
 const { app } = await createApplication(url, snapshot, true)
 return renderToString(app, context)
}
