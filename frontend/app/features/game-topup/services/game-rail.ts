export function revealFocusedGame(event: FocusEvent) {
  const rail = event.currentTarget
  const target = event.target
  if (!(rail instanceof HTMLElement) || !(target instanceof HTMLElement) || !target.matches(':focus-visible')) return

  const card = target.closest('.topup-game-card')
  if (card?.parentElement !== rail || rail.scrollWidth <= rail.clientWidth) return

  const style = getComputedStyle(rail)
  const viewportLeft = rail.getBoundingClientRect().left + rail.clientLeft
  const left = viewportLeft + (Number.parseFloat(style.paddingLeft) || 0)
  const right = viewportLeft + rail.clientWidth - (Number.parseFloat(style.paddingRight) || 0)
  const targetBounds = target.getBoundingClientRect()
  if (targetBounds.left >= left - 0.5 && targetBounds.right <= right + 0.5) return

  // Align to the card's snap point so snapping cannot return focus to a clipped position.
  const cardBounds = card.getBoundingClientRect()
  const offset = style.direction === 'rtl' ? cardBounds.right - right : cardBounds.left - left
  rail.scrollBy({ left: offset, behavior: 'instant' })
}
