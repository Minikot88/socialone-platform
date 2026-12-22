import { renderToString } from '@vue/server-renderer'
import { createApplication } from '../legacy/application'
import type { PublicData } from '../app/public-data'
export { businessMeta } from '../app/features/support/services/business-content'
export async function render(url: string, snapshot?: PublicData, context: { modules?: Set<string> } = {}) {
 const { app } = await createApplication(url, snapshot, true)
 return renderToString(app, context)
}
