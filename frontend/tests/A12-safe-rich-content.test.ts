import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SafeRichContent from '../app/components/SafeRichContent.vue'

describe('SafeRichContent', () => {
  it('renders the supported formatting with semantic elements', () => {
    const page = mount(SafeRichContent, { props: { source: '# Heading\n**bold** and *italic*\n- first\n- second' } })
    expect(page.find('h2').text()).toBe('Heading')
    expect(page.find('strong').text()).toBe('bold')
    expect(page.find('em').text()).toBe('italic')
    expect(page.findAll('li').map(item => item.text())).toEqual(['first', 'second'])
  })

  it('escapes pasted HTML and script payloads before rendering', () => {
    const page = mount(SafeRichContent, { props: { source: '<img src=x onerror=alert(1)>\n**<script>alert(2)</script>**' } })
    expect(page.find('img').exists()).toBe(false)
    expect(page.find('script').exists()).toBe(false)
    expect(page.html()).toContain('&lt;img src=x onerror=alert(1)&gt;')
    expect(page.html()).toContain('&lt;script&gt;alert(2)&lt;/script&gt;')
  })
})
