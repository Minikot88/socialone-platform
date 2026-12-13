import { Teleport, camelize as camelize$1, computed, createBlock, createCommentVNode, createTextVNode, createVNode, defineComponent, getCurrentInstance, guardReactiveProps, h, inject, mergeProps, nextTick, normalizeProps, normalizeStyle, onActivated, onBeforeMount, onBeforeUnmount, onBeforeUpdate, onDeactivated, onMounted, onUnmounted, onUpdated, openBlock, provide, reactive, ref, renderSlot, resolveDynamicComponent, shallowRef, toDisplayString, toHandlerKey, toRef, toRefs, toValue, triggerRef, unref, useAttrs, useId, useSSRContext, vShow, watch, watchEffect, withCtx, withDirectives, withModifiers } from "vue";
import { ssrInterpolate, ssrRenderAttrs, ssrRenderComponent, ssrRenderSlot } from "vue/server-renderer";
import { createGlobalState, createSharedComposable, defaultWindow, onKeyStroke, reactiveOmit, unrefElement, useEventListener, useMounted, useVModel } from "@vueuse/core";
import { b as cn, c as renderSlotFragments, o as Button_default, s as Primitive, x as render } from "../entry-server.js";
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/shared/createContext.js
/**
* The exact reka-ui version, replaced at build time (see `tsdown.config.ts`).
* Falls back to `'dev'` when the source is compiled without the define.
*/
var VERSION = "2.12.0";
function getSymbolDescription(providerComponentName, contextName) {
	return contextName ?? (typeof providerComponentName === "string" ? `${providerComponentName}Context` : providerComponentName.join("/"));
}
function createContextWithKey(providerComponentName, injectionKey) {
	/**
	* @param fallback The context value to return if the injection fails.
	*
	* @throws When context injection failed and no fallback is specified.
	* This happens when the component injecting the context is not a child of the root component providing the context.
	*/
	const injectContext = (fallback) => {
		const context = inject(injectionKey, fallback);
		if (context) return context;
		if (context === null) return context;
		throw new Error(`Injection \`${injectionKey.toString()}\` not found. Component must be used within ${Array.isArray(providerComponentName) ? `one of the following components: ${providerComponentName.join(", ")}` : `\`${providerComponentName}\``}`);
	};
	const provideContext = (contextValue) => {
		provide(injectionKey, contextValue);
		return contextValue;
	};
	return [injectContext, provideContext];
}
/**
* Create a context keyed in the global symbol registry under `reka-ui@<version>:<name>`.
*
* @internal
*/
function createVersionedContext(version, providerComponentName, contextName) {
	return createContextWithKey(providerComponentName, Symbol.for(`reka-ui@${version}:${getSymbolDescription(providerComponentName, contextName)}`));
}
/**
* Internal variant of {@link createContext} for reka-ui's own contexts.
*
* The key lives in the global symbol registry and includes the exact package
* version, so two copies of the same reka-ui version (e.g. a duplicated
* install sharing one Vue) can provide and inject each other's contexts,
* while different versions stay isolated.
*
* @internal
*/
function createRekaContext(providerComponentName, contextName) {
	return createVersionedContext(VERSION, providerComponentName, contextName);
}
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/shared/getActiveElement.js
function getActiveElement() {
	let activeElement = document.activeElement;
	if (activeElement == null) return null;
	while (activeElement != null && activeElement.shadowRoot != null && activeElement.shadowRoot.activeElement != null) activeElement = activeElement.shadowRoot.activeElement;
	return activeElement;
}
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/shared/handleAndDispatchCustomEvent.js
function handleAndDispatchCustomEvent(name, handler, detail) {
	const target = detail.originalEvent.target;
	const event = new CustomEvent(name, {
		bubbles: false,
		cancelable: true,
		detail
	});
	if (handler) target.addEventListener(name, handler, { once: true });
	target.dispatchEvent(event);
}
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/ConfigProvider/ConfigProvider.js
var [injectConfigProviderContext, provideConfigProviderContext] = /*#__PURE__*/ createRekaContext("ConfigProvider");
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/shared/bodyPointerEvents.js
var locks = /* @__PURE__ */ new WeakMap();
/**
* Adds `owner` to the body `pointer-events` lock of `doc` and sets it to `none`.
* The first owner saves the body's current inline value.
*/
function acquireBodyPointerEvents(doc, owner) {
	let lock = locks.get(doc);
	if (!lock) {
		lock = {
			owners: /* @__PURE__ */ new Set(),
			original: doc.body.style.pointerEvents
		};
		locks.set(doc, lock);
	}
	lock.owners.add(owner);
	doc.body.style.pointerEvents = "none";
}
/**
* Removes `owner` from the lock of `doc`; the last owner out restores the saved
* value. Releasing an owner that never acquired is a no-op.
*/
function releaseBodyPointerEvents(doc, owner) {
	const lock = locks.get(doc);
	if (!lock?.owners.delete(owner)) return;
	if (lock.owners.size === 0) {
		locks.delete(doc);
		doc.body.style.pointerEvents = lock.original;
	}
}
// node_modules/.pnpm/@vueuse+shared@14.4.0_vue@3.5.47_typescript@5.9.3_/node_modules/@vueuse/shared/dist/index.js
var isClient = typeof window !== "undefined" && typeof document !== "undefined";
typeof WorkerGlobalScope !== "undefined" && globalThis instanceof WorkerGlobalScope;
var isIOS = /* #__PURE__ */ getIsIOS();
function getIsIOS() {
	var _window, _window2, _window3;
	return isClient && !!((_window = window) === null || _window === void 0 || (_window = _window.navigator) === null || _window === void 0 ? void 0 : _window.userAgent) && (/iP(?:ad|hone|od)/.test(window.navigator.userAgent) || ((_window2 = window) === null || _window2 === void 0 || (_window2 = _window2.navigator) === null || _window2 === void 0 ? void 0 : _window2.maxTouchPoints) > 2 && /iPad|Macintosh/.test((_window3 = window) === null || _window3 === void 0 ? void 0 : _window3.navigator.userAgent));
}
function getLifeCycleTarget(target) {
	return target || getCurrentInstance();
}
/**
* Call onBeforeUnmount() if it's inside a component lifecycle, if not, do nothing
*
* @param fn
* @param target
*/
function tryOnBeforeUnmount(fn, target) {
	if (getLifeCycleTarget(target)) onBeforeUnmount(fn, target);
}
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/shared/useBodyScrollLock.js
var pointerEventsOwner = Symbol("useBodyScrollLock");
var useBodyLockStackCount = createSharedComposable(() => {
	const map = ref(/* @__PURE__ */ new Map());
	const initialOverflow = ref();
	let initialInlineStyle;
	const locked = computed(() => {
		for (const value of map.value.values()) if (value) return true;
		return false;
	});
	const context = injectConfigProviderContext({ scrollBody: ref(true) });
	let stopTouchListeners = null;
	const resetBodyStyle = () => {
		if (initialInlineStyle) {
			document.body.style.paddingRight = initialInlineStyle.paddingRight;
			document.body.style.marginRight = initialInlineStyle.marginRight;
			initialInlineStyle = void 0;
		}
		releaseBodyPointerEvents(document, pointerEventsOwner);
		document.documentElement.style.removeProperty("--scrollbar-width");
		document.body.style.overflow = initialOverflow.value ?? "";
		isIOS && stopTouchListeners?.();
		initialOverflow.value = void 0;
	};
	watch(locked, (val, oldVal) => {
		if (!isClient) return;
		if (!val) {
			if (oldVal) resetBodyStyle();
			return;
		}
		if (initialOverflow.value === void 0) initialOverflow.value = document.body.style.overflow;
		const verticalScrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
		if (verticalScrollbarWidth > 0) {
			const { style } = document.body;
			initialInlineStyle ??= {
				paddingRight: style.paddingRight,
				marginRight: style.marginRight
			};
			const scrollBody = context.scrollBody?.value;
			if (scrollBody) {
				const option = typeof scrollBody === "object" ? scrollBody : {};
				const { padding = option.margin !== true, margin = false } = option;
				const computedStyle = getComputedStyle(document.body);
				const resolve = (value, existing) => value === true ? `${(Number.parseFloat(existing) || 0) + verticalScrollbarWidth}px` : typeof value === "number" ? `${value}px` : String(value);
				const paddingRight = padding === false ? void 0 : resolve(padding, computedStyle.paddingRight);
				const marginRight = margin === false ? void 0 : resolve(margin, computedStyle.marginRight);
				if (paddingRight !== void 0) style.paddingRight = paddingRight;
				if (marginRight !== void 0) style.marginRight = marginRight;
			}
			document.documentElement.style.setProperty("--scrollbar-width", `${verticalScrollbarWidth}px`);
			document.body.style.overflow = "hidden";
		}
		if (isIOS) {
			let touchStart;
			const stopTrackingListener = useEventListener(document, [
				"touchstart",
				"touchend",
				"touchcancel"
			], (e) => {
				const touch = e.touches[0];
				touchStart = e.type === "touchstart" && e.touches.length === 1 ? {
					identifier: touch.identifier,
					x: touch.clientX,
					y: touch.clientY
				} : void 0;
			}, { passive: true });
			const stopTouchMoveListener = useEventListener(document, "touchmove", (e) => {
				const touch = e.touches[0];
				if (touchStart && e.touches.length === 1 && touch.identifier === touchStart.identifier && Math.hypot(touch.clientX - touchStart.x, touch.clientY - touchStart.y) <= .01) return;
				touchStart = void 0;
				preventDefault(e);
			}, { passive: false });
			stopTouchListeners = () => {
				stopTrackingListener();
				stopTouchMoveListener();
			};
		}
		nextTick(() => {
			if (!locked.value) return;
			acquireBodyPointerEvents(document, pointerEventsOwner);
			document.body.style.overflow = "hidden";
		});
	}, {
		immediate: true,
		flush: "sync"
	});
	return map;
});
function useBodyScrollLock(initialState) {
	const id = Math.random().toString(36).substring(2, 7);
	const map = useBodyLockStackCount();
	map.value.set(id, initialState ?? false);
	const locked = computed({
		get: () => map.value.get(id) ?? false,
		set: (value) => map.value.set(id, value)
	});
	tryOnBeforeUnmount(() => {
		map.value.delete(id);
	});
	return locked;
}
function checkOverflowScroll(ele) {
	const style = window.getComputedStyle(ele);
	if (style.overflowX === "scroll" || style.overflowY === "scroll" || style.overflowX === "auto" && ele.clientWidth < ele.scrollWidth || style.overflowY === "auto" && ele.clientHeight < ele.scrollHeight) return true;
	else {
		const parent = ele.parentNode;
		if (!(parent instanceof Element) || parent.tagName === "BODY") return false;
		return checkOverflowScroll(parent);
	}
}
function preventDefault(rawEvent) {
	const e = rawEvent || window.event;
	const _target = e.target;
	if (_target instanceof Element && checkOverflowScroll(_target)) return false;
	if (e.touches.length > 1) return true;
	if (e.preventDefault && e.cancelable) e.preventDefault();
	return false;
}
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/shared/useEmitAsProps.js
/**
* The `useEmitAsProps` function is a TypeScript utility that converts emitted events into props for a
* Vue component.
*
* @template Name - The event name string union type.
* @template Fn - The emit function type.
*
* @param emit - The `emit` parameter is a function that is used to emit events from a component. It
*
* takes two parameters: `name` which is the name of the event to be emitted, and `...args` which are
* the arguments to be passed along with the event.
* @returns The function `useEmitAsProps` returns an object that maps event names to functions that
* call the `emit` function with the corresponding event name and arguments.
*/
function useEmitAsProps(emit) {
	const vm = getCurrentInstance();
	const events = vm?.type.emits;
	const result = {};
	if (!events?.length) console.warn(`No emitted event found. Please check component: ${vm?.type.__name}`);
	events?.forEach((ev) => {
		result[toHandlerKey(camelize$1(ev))] = (...arg) => emit(ev, ...arg);
	});
	return result;
}
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/shared/resolveElement.js
/**
* Resolve the element rendered by a template ref target.
*
* A component with a fragment, text or comment root has a text/comment node as `$el`.
* Its next element sibling is used only when it sits before the end anchor of the
* component's fragment, so an element that merely follows the component is never returned.
*
* @param target - The DOM element or component instance a ref points at.
* @returns The element, or `undefined` when the target renders none.
*/
function resolveElement(target) {
	if (target && "$el" in target && ["#text", "#comment"].includes(target.$el?.nodeName)) {
		let vnode = target.$.subTree;
		while (vnode.component) vnode = vnode.component.subTree;
		const next = target.$el.nextElementSibling;
		return vnode.anchor && next && next.compareDocumentPosition(vnode.anchor) & 4 ? next : void 0;
	}
	return unrefElement(target);
}
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/shared/useForwardExpose.js
/**
* Expose this component's props and a forwarded child's public values and root node.
*
* `$el` preserves Vue's native root node. For text and comment roots,
* `currentElement` resolves the first element inside the forwarded child, or `undefined`.
*
* @returns An object with `forwardRef`, `currentRef`, and `currentElement`.
*/
function useForwardExpose() {
	const instance = getCurrentInstance();
	const currentRef = ref();
	const currentElement = computed(() => resolveCurrentElement());
	onUpdated(() => {
		if (currentElement.value !== resolveCurrentElement()) triggerRef(currentRef);
	});
	function resolveCurrentElement() {
		return resolveElement(currentRef.value);
	}
	if (!isClient) return {
		forwardRef: (ref$1) => {
			currentRef.value = ref$1;
		},
		currentRef,
		currentElement
	};
	const localExpose = Object.assign({}, instance.exposed);
	const ret = {};
	for (const key in instance.props) Object.defineProperty(ret, key, {
		enumerable: true,
		configurable: true,
		get: () => instance.props[key]
	});
	if (Object.keys(localExpose).length > 0) for (const key in localExpose) Object.defineProperty(ret, key, {
		enumerable: true,
		configurable: true,
		get: () => localExpose[key]
	});
	Object.defineProperty(ret, "$el", {
		enumerable: true,
		configurable: true,
		get: () => {
			const ref$1 = currentRef.value;
			return ref$1 ? ref$1 instanceof Element ? ref$1 : ref$1.$el : instance.vnode.el;
		}
	});
	instance.exposed = ret;
	let mergedRef;
	let mergedChildExposed;
	let mergedChildKeys = [];
	function hasMergedKeys(childExposed) {
		let count = 0;
		for (const key in childExposed) if (mergedChildKeys[count++] !== key) return false;
		return count === mergedChildKeys.length;
	}
	/**
	* Set the forwarded ref and merge the child's exposed values.
	*
	* Null refs and wrapped refs without an element clear forwarded state and the
	* cached element so detached content can be collected.
	*
	* Vue calls a function ref on every patch of the node it sits on, so a call with the
	* component that is already forwarded, whose own exposed object has not been replaced and
	* still has the same keys, keeps the merged object instead of building it again.
	*
	* @param ref - The current DOM element, component instance, or null on removal.
	*/
	function forwardRef(ref$1) {
		if (ref$1 && ref$1 === mergedRef && ref$1 === currentRef.value && ref$1.$.exposed === mergedChildExposed && ref$1.$el && hasMergedKeys(mergedChildExposed)) return;
		currentRef.value = ref$1 && "$el" in ref$1 && !ref$1.$el ? null : ref$1;
		mergedRef = void 0;
		mergedChildExposed = void 0;
		mergedChildKeys = [];
		if (!ref$1 || !currentRef.value) {
			instance.exposed = ret;
			currentElement.value;
			return;
		}
		if (!(ref$1 instanceof Element) && !Object.hasOwn(ref$1, "$el")) {
			const childExposed = ref$1.$.exposed;
			let merged = ret;
			for (const key in childExposed) {
				mergedChildKeys.push(key);
				if (merged === ret) merged = Object.defineProperties({}, Object.getOwnPropertyDescriptors(ret));
				const own = Object.getOwnPropertyDescriptor(ret, key);
				Object.defineProperty(merged, key, {
					enumerable: true,
					configurable: true,
					get: () => {
						const forwarded = currentRef.value;
						const forwardedExposed = forwarded instanceof Element ? void 0 : forwarded?.$?.exposed;
						return forwardedExposed && key in forwardedExposed ? forwardedExposed[key] : own?.get?.();
					}
				});
			}
			instance.exposed = merged;
			mergedRef = ref$1;
			mergedChildExposed = childExposed;
		}
	}
	return {
		forwardRef,
		currentRef,
		currentElement
	};
}
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/shared/useForwardProps.js
/**
* The `useForwardProps` function in TypeScript takes in a set of props and returns a computed value
* that combines default props with assigned props from the current instance.
* @param {T} props - The `props` parameter is an object that represents the props passed to a
* component.
* @returns computed value that combines the default props, preserved props, and assigned props.
*/
function useForwardProps(props) {
	const vm = getCurrentInstance();
	const defaultProps = Object.keys(vm?.type.props ?? {}).reduce((prev, curr) => {
		const defaultValue = (vm?.type.props[curr]).default;
		if (defaultValue !== void 0) prev[curr] = defaultValue;
		return prev;
	}, {});
	const refProps = toRef(props);
	return computed(() => {
		const preservedProps = {};
		const assignedProps = vm?.vnode.props ?? {};
		Object.keys(assignedProps).forEach((key) => {
			preservedProps[camelize$1(key)] = assignedProps[key];
		});
		return Object.keys({
			...defaultProps,
			...preservedProps
		}).reduce((prev, curr) => {
			if (refProps.value[curr] !== void 0) prev[curr] = refProps.value[curr];
			return prev;
		}, {});
	});
}
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/shared/useForwardPropsEmits.js
function useForwardPropsEmits(props, emit) {
	const parsedProps = useForwardProps(props);
	const emitsAsProps = emit ? useEmitAsProps(emit) : {};
	return computed(() => ({
		...parsedProps.value,
		...emitsAsProps
	}));
}
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/shared/useAgentRegistration.js
var KEY = Symbol.for("reka-ui:agent");
var agentRegistrar = globalThis[KEY] ||= {};
function useAgentRegistration(kind, context, props, element, extra) {
	agentRegistrar.root?.(kind, context, props, element, extra);
}
// node_modules/.pnpm/aria-hidden@1.2.6/node_modules/aria-hidden/dist/es2015/index.js
var getDefaultParent = function(originalTarget) {
	if (typeof document === "undefined") return null;
	return (Array.isArray(originalTarget) ? originalTarget[0] : originalTarget).ownerDocument.body;
};
var counterMap = /* @__PURE__ */ new WeakMap();
var uncontrolledNodes = /* @__PURE__ */ new WeakMap();
var markerMap = {};
var lockCount = 0;
var unwrapHost = function(node) {
	return node && (node.host || unwrapHost(node.parentNode));
};
var correctTargets = function(parent, targets) {
	return targets.map(function(target) {
		if (parent.contains(target)) return target;
		var correctedTarget = unwrapHost(target);
		if (correctedTarget && parent.contains(correctedTarget)) return correctedTarget;
		console.error("aria-hidden", target, "in not contained inside", parent, ". Doing nothing");
		return null;
	}).filter(function(x) {
		return Boolean(x);
	});
};
/**
* Marks everything except given node(or nodes) as aria-hidden
* @param {Element | Element[]} originalTarget - elements to keep on the page
* @param [parentNode] - top element, defaults to document.body
* @param {String} [markerName] - a special attribute to mark every node
* @param {String} [controlAttribute] - html Attribute to control
* @return {Undo} undo command
*/
var applyAttributeToOthers = function(originalTarget, parentNode, markerName, controlAttribute) {
	var targets = correctTargets(parentNode, Array.isArray(originalTarget) ? originalTarget : [originalTarget]);
	if (!markerMap[markerName]) markerMap[markerName] = /* @__PURE__ */ new WeakMap();
	var markerCounter = markerMap[markerName];
	var hiddenNodes = [];
	var elementsToKeep = /* @__PURE__ */ new Set();
	var elementsToStop = new Set(targets);
	var keep = function(el) {
		if (!el || elementsToKeep.has(el)) return;
		elementsToKeep.add(el);
		keep(el.parentNode);
	};
	targets.forEach(keep);
	var deep = function(parent) {
		if (!parent || elementsToStop.has(parent)) return;
		Array.prototype.forEach.call(parent.children, function(node) {
			if (elementsToKeep.has(node)) deep(node);
			else try {
				var attr = node.getAttribute(controlAttribute);
				var alreadyHidden = attr !== null && attr !== "false";
				var counterValue = (counterMap.get(node) || 0) + 1;
				var markerValue = (markerCounter.get(node) || 0) + 1;
				counterMap.set(node, counterValue);
				markerCounter.set(node, markerValue);
				hiddenNodes.push(node);
				if (counterValue === 1 && alreadyHidden) uncontrolledNodes.set(node, true);
				if (markerValue === 1) node.setAttribute(markerName, "true");
				if (!alreadyHidden) node.setAttribute(controlAttribute, "true");
			} catch (e) {
				console.error("aria-hidden: cannot operate on ", node, e);
			}
		});
	};
	deep(parentNode);
	elementsToKeep.clear();
	lockCount++;
	return function() {
		hiddenNodes.forEach(function(node) {
			var counterValue = counterMap.get(node) - 1;
			var markerValue = markerCounter.get(node) - 1;
			counterMap.set(node, counterValue);
			markerCounter.set(node, markerValue);
			if (!counterValue) {
				if (!uncontrolledNodes.has(node)) node.removeAttribute(controlAttribute);
				uncontrolledNodes.delete(node);
			}
			if (!markerValue) node.removeAttribute(markerName);
		});
		lockCount--;
		if (!lockCount) {
			counterMap = /* @__PURE__ */ new WeakMap();
			counterMap = /* @__PURE__ */ new WeakMap();
			uncontrolledNodes = /* @__PURE__ */ new WeakMap();
			markerMap = {};
		}
	};
};
/**
* Marks everything except given node(or nodes) as aria-hidden
* @param {Element | Element[]} originalTarget - elements to keep on the page
* @param [parentNode] - top element, defaults to document.body
* @param {String} [markerName] - a special attribute to mark every node
* @return {Undo} undo command
*/
var hideOthers = function(originalTarget, parentNode, markerName) {
	if (markerName === void 0) markerName = "data-aria-hidden";
	var targets = Array.from(Array.isArray(originalTarget) ? originalTarget : [originalTarget]);
	var activeParentNode = parentNode || getDefaultParent(originalTarget);
	if (!activeParentNode) return function() {
		return null;
	};
	targets.push.apply(targets, Array.from(activeParentNode.querySelectorAll("[aria-live], script")));
	return applyAttributeToOthers(targets, activeParentNode, markerName, "aria-hidden");
};
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/shared/useHideOthers.js
/**
* Hides other elements from assistive technology after the target's auto-focus.
* Restores them when the target clears or its owner starts unmounting, before
* focus can return to the background.
*/
function useHideOthers(target) {
	let undo;
	function release() {
		undo?.();
		undo = void 0;
	}
	watch(() => unrefElement(target), async (el, _, onCleanup) => {
		release();
		if (!el) return;
		let cancelled = false;
		onCleanup(() => {
			cancelled = true;
		});
		await nextTick();
		await nextTick();
		if (cancelled) return;
		let isInsideClosedPopover = false;
		try {
			isInsideClosedPopover = !!el?.closest("[popover]:not(:popover-open)");
		} catch {}
		if (!isInsideClosedPopover) {
			agentRegistrar.hiding?.();
			undo = hideOthers(el);
		}
	}, { flush: "sync" });
	onBeforeUnmount(release);
}
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/shared/useId.js
/**
* The `useId` function generates a unique identifier using a provided deterministic ID,
* a configured `<ConfigProvider>` ID source, or Vue's native `useId`.
* @param {string | null | undefined} [deterministicId] - The `useId` function you provided takes an
* optional parameter `deterministicId`, which can be a string, null, or undefined. If
* `deterministicId` is provided, the function will return it. Otherwise, it will generate an id using
* the configured ID source.
*/
function useId$1(deterministicId, prefix = "reka") {
	if (deterministicId) return deterministicId;
	const configProviderContext = injectConfigProviderContext({ useId: void 0 });
	const id = configProviderContext.useId ? configProviderContext.useId() : useId();
	return prefix ? `${prefix}-${id}` : id;
}
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/shared/useReferencedId.js
var entries = /* @__PURE__ */ new WeakMap();
function getEntry(context, key, reflect) {
	let byKey = entries.get(context);
	if (!byKey) entries.set(context, byKey = {});
	let entry = byKey[key];
	if (entry) return entry;
	entry = byKey[key] = {
		claims: /* @__PURE__ */ new Map(),
		types: /* @__PURE__ */ new Set(),
		id: shallowRef()
	};
	if (reflect) {
		const descriptor = Object.getOwnPropertyDescriptor(context, key);
		let value = descriptor?.value;
		const readGenerated = descriptor?.get ? () => descriptor.get.call(context) : () => value;
		const { types, id } = entry;
		Object.defineProperty(context, key, {
			configurable: true,
			enumerable: true,
			get() {
				const reader = getCurrentInstance();
				const generated = readGenerated();
				return reader && types.has(reader.type) ? generated : id.value || generated;
			},
			set: descriptor?.set ? (next) => {
				descriptor.set.call(context, next);
			} : (next) => {
				value = next;
			}
		});
	}
	return entry;
}
function syncEntry(entry) {
	const first = entry.claims.values().next().value;
	if (entry.id.value !== first) entry.id.value = first;
}
function getConsumerId(instance) {
	const id = instance.attrs.id;
	return typeof id === "string" && id ? id : void 0;
}
function getProvides(instance) {
	return instance.provides;
}
function findProvider(instance, context) {
	for (let parent = instance.parent; parent; parent = parent.parent) {
		const provides = getProvides(parent);
		if (parent.parent && provides === getProvides(parent.parent)) continue;
		if (Object.getOwnPropertySymbols(provides).some((symbol) => provides[symbol] === context)) return parent;
	}
}
function forEachRendered(vnode, visit) {
	if (!vnode) return;
	if (vnode.component) {
		visit(vnode.component);
		forEachRendered(vnode.component.subTree, visit);
	} else if (vnode.suspense) {
		forEachRendered(vnode.suspense.activeBranch, visit);
		forEachRendered(vnode.suspense.pendingBranch, visit);
	} else if (Array.isArray(vnode.children)) for (const child of vnode.children) forEachRendered(child, visit);
}
/**
* Re-renders what the context's provider has rendered so far. Any of it may have read
* `context[key]` before it became a getter, wherever it sits relative to the claiming
* part, and only reads through the getter follow the claim. Runs once per context and key,
* on the first claim; parts rendered later read the getter anyway.
*/
function updateProviderTree(instance, context) {
	const provider = findProvider(instance, context);
	if (!provider || !provider.update) return;
	provider.proxy?.$forceUpdate();
	forEachRendered(provider.subTree, (rendered) => {
		if (rendered !== instance && !rendered.isUnmounted && rendered.update) rendered.proxy?.$forceUpdate();
	});
}
/**
* With `asChild`, an `id` on the child element wins over the one the part passes down. It
* is the child's own when it differs from that one.
*/
function getChildId(instance) {
	const id = (instance.subTree?.el)?.id;
	return id && id !== instance.subTree.props?.id ? id : void 0;
}
function track(instance, context, key, reflect, asChild, inSetup) {
	const isFirstClaim = !entries.get(context)?.[key];
	const entry = getEntry(context, key, reflect);
	entry.types.add(instance.type);
	const claim = () => {
		const id = asChild && getChildId(instance) || getConsumerId(instance);
		if (id) entry.claims.set(instance, id);
		else entry.claims.delete(instance);
		syncEntry(entry);
	};
	claim();
	if (isFirstClaim && reflect) updateProviderTree(instance, context);
	let observer;
	let observed;
	if (asChild) {
		const observe = () => {
			claim();
			const element = instance.subTree?.el;
			if (element === observed || typeof MutationObserver === "undefined") return;
			observed = element ?? void 0;
			observer ??= new MutationObserver(claim);
			observer.disconnect();
			if (element instanceof Element) observer.observe(element, {
				attributes: true,
				attributeFilter: ["id"]
			});
		};
		if (inSetup) onMounted(observe, instance);
		else observe();
		onUpdated(observe, instance);
	} else onBeforeUpdate(claim, instance);
	onBeforeUnmount(() => {
		observer?.disconnect();
		entry.claims.delete(instance);
		syncEntry(entry);
	}, instance);
}
/**
* Called in the setup of a part whose id another part references through `context[key]`.
* A consumer `id` on the part, or with `asChild` on its child element, is claimed for that
* reference, so the referring part points at it. With several such parts, the first one
* wins; when it unmounts or drops its id, the next one does, or the reference falls back to
* the generated id. Changes to the `id` after mount are followed, as long as the part had
* one when it mounted.
*
* Without a consumer `id`, this does nothing; with `asChild`, it only looks for an id on the
* child element once mounted.
*
* `reflect: false` leaves `context[key]` as it is, for a caller that reads the claim with
* `getReferencedId` instead.
*/
function claimReferencedId(context, key, reflect = true) {
	const instance = getCurrentInstance();
	if (!instance) return;
	const asChild = !!instance.props.asChild;
	if (getConsumerId(instance)) track(instance, context, key, reflect, asChild, true);
	else if (asChild) onMounted(() => {
		if (getChildId(instance)) track(instance, context, key, reflect, true, false);
	});
}
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/shared/useStateMachine.js
/**
* The `useStateMachine` function is a TypeScript function that creates a state machine and returns the
* current state and a dispatch function to update the state based on events.
* @param initialState - The `initialState` parameter is the initial state of the state machine. It
* represents the starting point of the state machine's state.
* @param machine - The `machine` parameter is an object that represents a state machine. It should
* have keys that correspond to the possible states of the machine, and the values should be objects
* that represent the possible events and their corresponding next states.
* @returns The `useStateMachine` function returns an object with two properties: `state` and
* `dispatch`.
*/
function useStateMachine(initialState, machine) {
	const state = ref(initialState);
	function reducer(event) {
		return machine[state.value][event] ?? state.value;
	}
	const dispatch = (event) => {
		state.value = reducer(event);
	};
	return {
		state,
		dispatch
	};
}
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/shared/useTriggerId.js
var mountedContents = /* @__PURE__ */ new WeakMap();
function useMountedContents(context) {
	let count = mountedContents.get(context);
	if (!count) {
		count = ref(0);
		mountedContents.set(context, count);
	}
	return count;
}
/**
* Backs the given string properties of a context object with refs, so the context
* keeps its plain `string` types while templates that read those properties
* re-render when they change.
*/
function defineReactiveIds(context, keys) {
	for (const key of keys) {
		const id = ref(context[key]);
		Object.defineProperty(context, key, {
			enumerable: true,
			get: () => id.value,
			set: (value) => {
				id.value = value;
			}
		});
	}
	return context;
}
/**
* Resolves the id a trigger renders and stores it on `context.triggerId`, which the
* related content reads for `aria-labelledby`.
*
* - An `id` the consumer passes to the trigger wins.
* - Otherwise the id already on the context is kept, or `generate` fills it.
* - Once mounted, and after every update, the id the element really rendered wins:
*   with `asChild`, an `id` on the child element overrides the one passed down, and a
*   consumer `id` that changes after mount is picked up.
*/
function useTriggerId(context, element, generate) {
	const attrs = useAttrs();
	let consumerId = attrs.id;
	if (typeof consumerId === "string" && consumerId) context.triggerId = consumerId;
	else if (!context.triggerId && generate) context.triggerId = generate();
	onBeforeUpdate(() => {
		if (attrs.id === consumerId) return;
		consumerId = attrs.id;
		if (typeof consumerId === "string" && consumerId) context.triggerId = consumerId;
	});
	const syncRendered = () => {
		const renderedId = element.value?.id;
		if (renderedId && renderedId !== context.triggerId) context.triggerId = renderedId;
	};
	onMounted(syncRendered);
	onUpdated(syncRendered);
}
/**
* The content-side counterpart of `useTriggerId`: resolves the id a content renders and
* stores it on `context.contentId`, which the related trigger reads for `aria-controls`.
* An element hydrated from server HTML keeps the id of the server render, which wins
* here over an id the client generated differently.
*/
function useContentId(context, element) {
	useTriggerId({
		get triggerId() {
			return context.contentId;
		},
		set triggerId(id) {
			context.contentId = id;
		}
	}, element);
	useContentElement(context, element);
}
/**
* Keeps `context.contentId` on the id `element` rendered, for an element that comes and
* goes while the caller stays mounted. Part of `useContentId`; called on its own when
* the element that carries the id is not the one the caller's own `id` attribute lands on.
*/
function useContentElement(context, element) {
	watch(element, (el) => {
		if (el?.id && el.id !== context.contentId) context.contentId = el.id;
	}, { flush: "post" });
}
/**
* Records that the calling content has rendered `element`, which `useRenderedContentId`
* reads on the trigger side. `key` is an object both sides share: the context that holds
* `contentId`, unless the trigger passes another one.
*
* A mounted content counts while its element is rendered. It stops counting while it
* renders none (an `asChild` content whose slot is empty) and while `KeepAlive` holds it
* deactivated, unless its element stayed in the document, as teleported content does.
*
* The count first changes right before the caller mounts and unmounts, not in
* `onMounted`: the trigger then updates in the same pass that adds or removes the
* content. A write from a mounted hook would re-render the trigger in a second pass,
* which reorders whatever else waits on `nextTick` around an opening content, such as
* moving focus into it. The later checks only write when the content turns out to have
* no element, or gains or loses it while mounted.
*/
function useContentMounted(key, element) {
	const count = useMountedContents(key);
	const instance = getCurrentInstance();
	let isCounted = false;
	const setCounted = (value) => {
		if (value === isCounted) return;
		isCounted = value;
		count.value += value ? 1 : -1;
	};
	let isDeactivated = false;
	const isRendered = () => {
		const el = element.value;
		return !!el && (isDeactivated ? el.isConnected : !!el.parentNode);
	};
	let observer;
	let parent;
	const observe = () => {
		observer ??= new MutationObserver(() => {
			if (!isRendered()) {
				setCounted(false);
				if (isDeactivated) observer.disconnect();
				else instance.proxy?.$forceUpdate();
			} else if (!isDeactivated && element.value.parentNode !== parent) observe();
		});
		observer.disconnect();
		if (isDeactivated) {
			if (isCounted) observer.observe(element.value.getRootNode(), {
				childList: true,
				subtree: true
			});
			return;
		}
		parent = element.value?.parentNode;
		const root = instance.vnode.el;
		for (const node of parent ? [parent] : [root, root?.parentNode]) if (node) observer.observe(node, { childList: true });
	};
	const syncElement = () => {
		setCounted(isRendered());
		observe();
	};
	onBeforeMount(() => {
		for (let parent$1 = instance.parent; parent$1 && !isDeactivated; parent$1 = parent$1.parent) isDeactivated = !!parent$1.isDeactivated;
		setCounted(!isDeactivated);
	});
	onMounted(syncElement);
	watch(element, syncElement, { flush: "post" });
	onActivated(() => {
		isDeactivated = false;
		syncElement();
	});
	onDeactivated(() => {
		isDeactivated = true;
		syncElement();
	});
	onBeforeUnmount(() => {
		observer?.disconnect();
		setCounted(false);
	});
}
/**
* The id a trigger may reference (`aria-controls`, `aria-describedby`): the id the
* content rendered, while a content has its element rendered. `undefined` otherwise, which
* includes the server render and the first render of a hydrating trigger, so that the
* reference is patched onto the trigger once the content exists instead of being left
* as the server wrote it. Needs `useContentMounted` on the content side.
*/
function useRenderedContentId(context, key = context) {
	const count = useMountedContents(key);
	return computed(() => count.value > 0 && context.contentId || void 0);
}
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/Presence/usePresence.js
/**
* Keep content mounted until its exit animation completes.
*
* The node watcher releases live computed styles, animation listeners, and
* pending fill-mode timers when the node changes or the component unmounts.
*
* @param present - Whether the content is requested to be present.
* @param node - The active content element, or undefined after removal.
* @returns An object containing `isPresent`, which stays true during exit animations.
*/
function usePresence(present, node) {
	const stylesRef = ref();
	const prevAnimationNameRef = ref("none");
	const prevPresentRef = ref(present);
	const initialState = present.value ? "mounted" : "unmounted";
	let timeoutId;
	const ownerWindow = node.value?.ownerDocument.defaultView ?? defaultWindow;
	const { state, dispatch } = useStateMachine(initialState, {
		mounted: {
			UNMOUNT: "unmounted",
			ANIMATION_OUT: "unmountSuspended"
		},
		unmountSuspended: {
			MOUNT: "mounted",
			ANIMATION_END: "unmounted"
		},
		unmounted: { MOUNT: "mounted" }
	});
	const dispatchCustomEvent = (name) => {
		if (isClient) {
			const customEvent = new CustomEvent(name, {
				bubbles: false,
				cancelable: false
			});
			node.value?.dispatchEvent(customEvent);
		}
	};
	let isEnterPending = false;
	const dispatchEnter = () => {
		dispatchCustomEvent("enter");
		if (getAnimationName(node.value) === "none") dispatchCustomEvent("after-enter");
	};
	watch(present, async (currentPresent, prevPresent) => {
		const hasPresentChanged = prevPresent !== currentPresent;
		await nextTick();
		if (hasPresentChanged) {
			isEnterPending = false;
			const prevAnimationName = prevAnimationNameRef.value;
			const currentAnimationName = getAnimationName(node.value);
			if (currentPresent) {
				dispatch("MOUNT");
				if (node.value) dispatchEnter();
				else isEnterPending = true;
			} else if (currentAnimationName === "none" || currentAnimationName === "undefined" || stylesRef.value?.display === "none") {
				dispatch("UNMOUNT");
				dispatchCustomEvent("leave");
				dispatchCustomEvent("after-leave");
			} else if (prevPresent && prevAnimationName !== currentAnimationName) {
				dispatch("ANIMATION_OUT");
				dispatchCustomEvent("leave");
			} else {
				dispatch("UNMOUNT");
				dispatchCustomEvent("after-leave");
			}
		}
	}, { immediate: true });
	/**
	* Triggering an ANIMATION_OUT during an ANIMATION_IN will fire an `animationcancel`
	* event for ANIMATION_IN after we have entered `unmountSuspended` state. So, we
	* make sure we only trigger ANIMATION_END for the currently active animation.
	*/
	const handleAnimationEnd = (event) => {
		if (event.target !== node.value) return;
		const currentAnimationName = getAnimationName(node.value);
		const isCurrentAnimation = currentAnimationName.includes(CSS.escape(event.animationName));
		const directionName = state.value === "mounted" ? "enter" : "leave";
		if (isCurrentAnimation) {
			dispatchCustomEvent(`after-${directionName}`);
			dispatch("ANIMATION_END");
			if (!prevPresentRef.value) {
				const currentFillMode = node.value.style.animationFillMode;
				node.value.style.animationFillMode = "forwards";
				timeoutId = ownerWindow?.setTimeout(() => {
					if (node.value?.style.animationFillMode === "forwards") node.value.style.animationFillMode = currentFillMode;
				});
			}
		}
		if (currentAnimationName === "none") dispatch("ANIMATION_END");
	};
	const handleAnimationStart = (event) => {
		if (event.target === node.value) prevAnimationNameRef.value = getAnimationName(node.value);
	};
	const watcher = watch(node, (newNode, _, onCleanup) => {
		if (newNode) {
			stylesRef.value = getComputedStyle(newNode);
			newNode.addEventListener("animationstart", handleAnimationStart);
			newNode.addEventListener("animationcancel", handleAnimationEnd);
			newNode.addEventListener("animationend", handleAnimationEnd);
			onCleanup(() => {
				stylesRef.value = void 0;
				if (timeoutId !== void 0) ownerWindow?.clearTimeout(timeoutId);
				newNode.removeEventListener("animationstart", handleAnimationStart);
				newNode.removeEventListener("animationcancel", handleAnimationEnd);
				newNode.removeEventListener("animationend", handleAnimationEnd);
			});
			if (isEnterPending) {
				isEnterPending = false;
				dispatchEnter();
			}
		} else dispatch("ANIMATION_END");
	}, { immediate: true });
	const stateWatcher = watch(state, (value) => {
		prevAnimationNameRef.value = value === "mounted" ? getAnimationName(node.value) : "none";
	});
	onUnmounted(() => {
		watcher();
		stateWatcher();
		if (timeoutId !== void 0) ownerWindow?.clearTimeout(timeoutId);
	});
	return { isPresent: computed(() => ["mounted", "unmountSuspended"].includes(state.value)) };
}
function getAnimationName(node) {
	return node ? getComputedStyle(node).animationName || "none" : "none";
}
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/Presence/Presence.js
var Presence_default = /*#__PURE__*/ defineComponent({
	name: "Presence",
	props: {
		present: {
			type: Boolean,
			required: true
		},
		forceMount: { type: Boolean }
	},
	slots: {},
	setup(props, { slots, expose }) {
		const { present, forceMount } = toRefs(props);
		const node = ref();
		const { isPresent } = usePresence(present, node);
		expose({ present: isPresent });
		let children = slots.default({ present: isPresent.value });
		children = renderSlotFragments(children || []);
		const instance = getCurrentInstance();
		if (children && children?.length > 1) {
			const componentName = instance?.parent?.type.name ? `<${instance.parent.type.name} />` : "component";
			throw new Error([
				`Detected an invalid children for \`${componentName}\` for  \`Presence\` component.`,
				"",
				"Note: Presence works similarly to `v-if` directly, but it waits for animation/transition to finished before unmounting. So it expect only one direct child of valid VNode type.",
				"You can apply a few solutions:",
				["Provide a single child element so that `presence` directive attach correctly.", "Ensure the first child is an actual element instead of a raw text node or comment node."].map((line) => `  - ${line}`).join("\n")
			].join("\n"));
		}
		return () => {
			if (forceMount.value || present.value || isPresent.value) return h(slots.default({ present: isPresent.value })[0], { ref: (v) => {
				const el = unrefElement(v);
				if (!el) {
					node.value = void 0;
					return el;
				}
				if (typeof el?.hasAttribute === "undefined") return el;
				if (el?.hasAttribute("data-reka-popper-content-wrapper")) node.value = el.firstElementChild;
				else node.value = el;
				return el;
			} });
			else return null;
		};
	}
});
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/Dialog/DialogRoot.js
var [injectDialogRootContext, provideDialogRootContext] = /*#__PURE__*/ createRekaContext("DialogRoot");
var DialogRoot_default = /* @__PURE__ */ defineComponent({
	inheritAttrs: false,
	__name: "DialogRoot",
	props: {
		open: {
			type: Boolean,
			required: false,
			default: void 0
		},
		defaultOpen: {
			type: Boolean,
			required: false,
			default: false
		},
		modal: {
			type: Boolean,
			required: false,
			default: true
		},
		unmountOnHide: {
			type: Boolean,
			required: false,
			default: true
		}
	},
	emits: ["update:open"],
	setup(__props, { emit: __emit }) {
		const props = __props;
		const open = useVModel(props, "open", __emit, {
			defaultValue: props.defaultOpen,
			passive: props.open === void 0
		});
		const triggerElement = ref();
		const contentElement = ref();
		const overlayPresent = ref(false);
		const { modal, unmountOnHide } = toRefs(props);
		const parentContext = injectDialogRootContext(null);
		const nestedOpenDialogCount = ref(0);
		let nestedOpenCounts;
		if (parentContext) {
			const nestedId = Symbol("nestedDialog");
			watch([open, nestedOpenDialogCount], ([isOpen, nestedCount]) => parentContext.onNestedOpenChange(nestedId, nestedCount + (isOpen ? 1 : 0)), { immediate: true });
			onBeforeUnmount(() => parentContext.onNestedOpenChange(nestedId, 0));
		}
		useAgentRegistration("dialog", provideDialogRootContext(defineReactiveIds({
			open,
			modal,
			unmountOnHide,
			openModal: () => {
				open.value = true;
			},
			onOpenChange: (value) => {
				open.value = value;
			},
			onOpenToggle: () => {
				open.value = !open.value;
			},
			contentId: "",
			titleId: "",
			descriptionId: "",
			triggerElement,
			contentElement,
			overlayPresent,
			nestedOpenDialogCount,
			onNestedOpenChange: (id, count) => {
				nestedOpenCounts ??= /* @__PURE__ */ new Map();
				if (count > 0) nestedOpenCounts.set(id, count);
				else nestedOpenCounts.delete(id);
				let total = 0;
				for (const nestedCount of nestedOpenCounts.values()) total += nestedCount;
				nestedOpenDialogCount.value = total;
			}
		}, ["contentId"])), props);
		return (_ctx, _cache) => {
			return renderSlot(_ctx.$slots, "default", {
				open: unref(open),
				close: () => open.value = false
			});
		};
	}
});
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/Dialog/DialogClose.js
var DialogClose_default$1 = /* @__PURE__ */ defineComponent({
	__name: "DialogClose",
	props: {
		asChild: {
			type: Boolean,
			required: false
		},
		as: {
			type: [
				String,
				Object,
				Function
			],
			required: false,
			default: "button"
		}
	},
	setup(__props) {
		const props = __props;
		useForwardExpose();
		const rootContext = injectDialogRootContext();
		return (_ctx, _cache) => {
			return openBlock(), createBlock(unref(Primitive), mergeProps(props, {
				type: __props.as === "button" ? "button" : void 0,
				onClick: _cache[0] || (_cache[0] = ($event) => unref(rootContext).onOpenChange(false))
			}), {
				default: withCtx(() => [renderSlot(_ctx.$slots, "default")]),
				_: 3
			}, 16, ["type"]);
		};
	}
});
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/shared/vShowWhenKept.js
var KEPT = "kept";
var isKept = (binding) => binding.arg === KEPT;
/** The vnode without the transition hooks, so that `vShow` only toggles the display. */
var withoutTransition = (vnode) => ({
	...vnode,
	transition: null
});
/**
* On mount, the renderer runs the enter (or appear) hooks of a transition itself unless it is
* `persisted`, which a `<Transition>` only sets for a `v-show` child of its own. `vShow` must not
* run them a second time.
*/
var forMount = (vnode) => vnode.transition?.persisted ? vnode : withoutTransition(vnode);
/**
* `v-show` that only acts while its argument is `'kept'`, for content that a root keeps mounted
* while closed (`unmountOnHide: false`): `v-show-when-kept:[kept ? 'kept' : null]="present"`.
*
* Otherwise it does nothing at all. A plain `v-show`, even always `true`, runs the enter hook of a
* wrapping `<Transition>` on mount, on top of the one the Transition runs itself. Switching between
* a `v-show` branch and a branch without it would remount the content and lose its state instead.
*
* Named `show` like `vShow`, so that hydration expects the `display: none` it renders on the server.
* @internal
*/
var vShowWhenKept = {
	name: "show",
	beforeMount(el, binding, vnode, prevVNode) {
		if (isKept(binding)) vShow.beforeMount(el, binding, forMount(vnode), prevVNode);
	},
	mounted(el, binding, vnode, prevVNode) {
		if (isKept(binding)) vShow.mounted(el, binding, forMount(vnode), prevVNode);
	},
	updated(el, binding, vnode, prevVNode) {
		const wasKept = prevVNode.dirs?.some((dir) => dir.dir === vShowWhenKept && isKept(dir)) ?? false;
		if (isKept(binding)) if (!wasKept) vShow.beforeMount(el, binding, withoutTransition(vnode), null);
		else vShow.updated(el, binding, vnode, prevVNode);
		else if (wasKept) vShow.updated(el, {
			...binding,
			value: true
		}, vnode, prevVNode);
	},
	beforeUnmount(el, binding, vnode, prevVNode) {
		if (isKept(binding)) vShow.beforeUnmount(el, binding, vnode, prevVNode);
	},
	getSSRProps(binding) {
		return isKept(binding) && !binding.value ? { style: { display: "none" } } : {};
	}
};
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/FocusScope/utils.js
var AUTOFOCUS_ON_MOUNT = "focusScope.autoFocusOnMount";
var AUTOFOCUS_ON_UNMOUNT = "focusScope.autoFocusOnUnmount";
var EVENT_OPTIONS = {
	bubbles: false,
	cancelable: true
};
var focusScopeNodes = /* @__PURE__ */ new WeakMap();
/**
* Whether focus has moved on from a scope that is unmounting, given by its container (the
* target of its unmount auto-focus event; read it while the event is dispatched). Focus is
* then on an element that is neither in that scope nor in a scope nested in it: something
* else took it while the scope was closing, typically another layer opened by the same
* interaction, and returning focus to the trigger would take it back from there.
*
* Focus that was merely dropped (on `body`, as when the focused element is removed) has not
* moved on. While a scope around this one is unmounting with it, focus is wherever that
* scope's own handler has just put it, so the answer is the one that scope got beforehand.
*/
function hasFocusLeftScope(container) {
	const ownerDocument = container?.ownerDocument;
	if (!ownerDocument) return false;
	const scope = focusScopeNodes.get(container);
	for (let parent = scope?.parent; parent; parent = parent.parent) if (parent.focusLeftAtUnmount !== void 0) return parent.focusLeftAtUnmount;
	let activeElement = ownerDocument.activeElement;
	while (activeElement?.shadowRoot?.activeElement) activeElement = activeElement.shadowRoot.activeElement;
	if (!activeElement || activeElement === ownerDocument.body || activeElement === ownerDocument.documentElement) return false;
	for (let node = activeElement; node; node = node.parentElement ?? node.getRootNode().host ?? null) {
		if (node === container) return false;
		for (let nested = focusScopeNodes.get(node); nested; nested = nested.parent) if (nested === scope) return false;
	}
	return true;
}
/** Like `Node.contains`, but crosses shadow boundaries by walking up through host elements. */
function containsComposed(container, node) {
	let current = node;
	while (current) {
		if (container.contains(current)) return true;
		current = current.getRootNode().host ?? null;
	}
	return false;
}
/**
* Attempts focusing the first element in a list of candidates.
* Stops when focus has actually moved.
*/
function focusFirst(candidates, { select = false } = {}) {
	const previouslyFocusedElement = getActiveElement();
	for (const candidate of candidates) {
		focus(candidate, { select });
		if (getActiveElement() !== previouslyFocusedElement) return true;
	}
}
/**
* Returns the first and last tabbable elements inside a container.
*/
function getTabbableEdges(container, candidates = getTabbableCandidates(container)) {
	return [findVisible(candidates, container), findVisible([...candidates].reverse(), container)];
}
/**
* Returns a list of potential tabbable candidates.
*
* NOTE: This is only a close approximation. For example it doesn't take into account cases like when
* elements are not visible. This cannot be worked out easily by just reading a property, but rather
* necessitate runtime knowledge (computed styles, etc). We deal with these cases separately.
*
* See: https://developer.mozilla.org/en-US/docs/Web/API/TreeWalker
* Credit: https://github.com/discord/focus-layers/blob/master/src/util/wrapFocus.tsx#L1
*/
function getTabbableCandidates(container) {
	const nodes = [];
	const walker = document.createTreeWalker(container, NodeFilter.SHOW_ELEMENT, { acceptNode: (node) => {
		const isHiddenInput = node.tagName === "INPUT" && node.type === "hidden";
		if (isDisabled(node) || node.hidden || isHiddenInput) return NodeFilter.FILTER_SKIP;
		return node.tabIndex >= 0 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
	} });
	while (walker.nextNode()) nodes.push(walker.currentNode);
	return keepRadioTabStops(nodes, container).sort((a, b) => {
		if (a.tabIndex === b.tabIndex) return 0;
		if (a.tabIndex === 0) return 1;
		if (b.tabIndex === 0) return -1;
		return a.tabIndex - b.tabIndex;
	});
}
/**
* Whether a control is disabled, by its own `disabled` or by a `<fieldset disabled>` around it.
* The `disabled` property does not report the latter, and such a control keeps `tabIndex` 0.
*/
function isDisabled(node) {
	return !!node.disabled || node.matches(":disabled");
}
function isRadioInput(node) {
	return node?.tagName === "INPUT" && node.type === "radio";
}
/** Whether `a` and `b` are radios of the same named group: same `name`, form owner and root. */
function isSameRadioGroup(a, b) {
	return isRadioInput(a) && isRadioInput(b) && a.name !== "" && a.name === b.name && a.form === b.form && a.getRootNode() === b.getRootNode();
}
/**
* A native radio group is a single tab stop: its checked radio, or any of its radios when
* none is checked. The other radios still report `tabIndex` 0, so drop them from `candidates`.
* Only a checked radio that is itself a visible candidate counts, so a group whose checked
* radio can't be tabbed to (or sits outside the container) keeps its other radios.
* The focused radio is kept even when it is not its group's tab stop (it can be focused
* from script), so that Tab is worked out from where focus actually is.
*/
function keepRadioTabStops(candidates, container) {
	const checkedRadios = candidates.filter((candidate) => isRadioInput(candidate) && candidate.checked && candidate.name !== "" && !isHidden(candidate, { upTo: container }));
	if (!checkedRadios.length) return candidates;
	const focusedElement = getActiveElement();
	return candidates.filter((candidate) => !isRadioInput(candidate) || candidate === focusedElement || checkedRadios.includes(candidate) || !checkedRadios.some((checked) => isSameRadioGroup(checked, candidate)));
}
/**
* Returns the tab stops that follow `element` in `candidates`, which are given in tabbing order.
* A native radio group is entered at its checked radio or, with nothing checked, at its first
* radio in tabbing order that can be seen. Its other radios are not tab stops, so Tab from a
* radio never lands on an unchecked radio of the same group. A radio that is not a candidate
* itself (e.g. `tabindex="-1"`) is placed at the radio of its group that is.
*/
function getTabStopsAfter(candidates, element) {
	let index = candidates.indexOf(element);
	if (index === -1) index = candidates.findIndex((candidate) => isSameRadioGroup(candidate, element));
	const groups = isRadioInput(element) ? [element] : [];
	return candidates.filter((candidate, i) => {
		if (!isRadioInput(candidate) || candidate.name === "") return i > index;
		if (isHidden(candidate, {})) return false;
		if (!candidate.checked && groups.some((radio) => isSameRadioGroup(radio, candidate))) return false;
		groups.push(candidate);
		return i > index;
	});
}
/**
* Returns the first visible element in a list.
* NOTE: Only checks visibility up to the `container`.
*/
function findVisible(elements, container) {
	for (const element of elements) if (!isHidden(element, { upTo: container })) return element;
}
function isHidden(node, { upTo }) {
	if (getComputedStyle(node).visibility === "hidden") return true;
	while (node) {
		if (upTo !== void 0 && node === upTo) return false;
		if (getComputedStyle(node).display === "none") return true;
		node = node.parentElement;
	}
	return false;
}
function isSelectableInput(element) {
	return element instanceof HTMLInputElement && "select" in element;
}
function focus(element, { select = false } = {}) {
	if (element && element.focus) {
		const previouslyFocusedElement = getActiveElement();
		element.focus({ preventScroll: true });
		if (element !== previouslyFocusedElement && isSelectableInput(element) && select) element.select();
	}
}
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/DismissableLayer/context.js
var context = /*#__PURE__*/ reactive({
	layersRoot: /* @__PURE__ */ new Set(),
	layersWithOutsidePointerEventsDisabled: /* @__PURE__ */ new Set(),
	branches: /* @__PURE__ */ new Set()
});
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/DismissableLayer/utils.js
var POINTER_DOWN_OUTSIDE = "dismissableLayer.pointerDownOutside";
var FOCUS_OUTSIDE = "dismissableLayer.focusOutside";
function isElement(node) {
	if (typeof node !== "object" || node === null) return false;
	const ownerWindow = node.ownerDocument?.defaultView;
	return typeof Element !== "undefined" && node instanceof Element || !!ownerWindow && node instanceof ownerWindow.Element;
}
function isLayerExist(layerElement, targetElement) {
	if (!isElement(targetElement)) return false;
	if (layerElement.contains(targetElement)) return true;
	const targetLayer = targetElement.closest("[data-dismissable-layer]");
	const mainLayer = layerElement.dataset.dismissableLayer === "" ? layerElement : layerElement.querySelector("[data-dismissable-layer]");
	if (mainLayer?.hasAttribute("data-editable-root") && targetLayer?.hasAttribute("data-editable-root")) {
		if (![...context.layersRoot].some((layer) => layer.contains(targetElement) && !layer.contains(layerElement))) return false;
	}
	const nodeList = Array.from(layerElement.ownerDocument.querySelectorAll("[data-dismissable-layer]"));
	if (targetLayer && (mainLayer === targetLayer || nodeList.indexOf(mainLayer) < nodeList.indexOf(targetLayer))) return true;
	else return false;
}
/**
* Listens for `pointerdown` outside a DOM subtree. We use `pointerdown` rather than `pointerup`
* to mimic layer dismissing behaviour present in OS.
* Returns props to pass to the node we want to check for outside events.
*/
function usePointerDownOutside(onPointerDownOutside, element, enabled = true, isPointerEventsEnabled = () => true) {
	const isPointerInsideDOMTree = ref(false);
	const handleClickRef = ref(() => {});
	const pointerEventsEnabled = /* @__PURE__ */ new WeakMap();
	/**
	* Work held back while a touch press outside is in flight, i.e. between its
	* `pointerdown` and the `click` its `pointerDownOutside` is deferred to.
	*/
	let isTouchPressPending = false;
	let heldUntilTouchPressEnds = [];
	let removeStoppedClickListener = () => {};
	function endTouchPress() {
		isTouchPressPending = false;
		removeStoppedClickListener();
		const held = heldUntilTouchPressEnds;
		heldUntilTouchPressEnds = [];
		held.forEach((run) => run());
	}
	/**
	* Runs `callback` once the touch press outside in flight has ended (right away
	* when there is none), after its deferred `pointerDownOutside`.
	*
	* iOS WebKit fires a tap's compatibility mouse events in a later task than its
	* pointer events, and its `mousedown` focuses the tapped button's focusable
	* ancestor. That focus move belongs to the press, so it must not be handled
	* before the press is: with a mouse, `pointerDownOutside` comes first, and a
	* trigger in a focusable container relies on that to close its own layer (#3360).
	*/
	function runAfterTouchPress(callback) {
		if (isTouchPressPending) heldUntilTouchPressEnds.push(callback);
		else callback();
	}
	watchEffect((cleanupFn) => {
		if (!isClient || !toValue(enabled)) return;
		const ownerDocument = element?.value?.ownerDocument ?? globalThis.document;
		const handlePointerCancel = () => endTouchPress();
		const handlePointerDownCapture = (event) => {
			if (isTouchPressPending) endTouchPress();
			pointerEventsEnabled.set(event, isPointerEventsEnabled());
		};
		const handlePointerDown = async (event) => {
			const target = event.target;
			if (!element?.value || !target) return;
			if (!(pointerEventsEnabled.get(event) ?? isPointerEventsEnabled())) {
				ownerDocument.removeEventListener("click", handleClickRef.value);
				isPointerInsideDOMTree.value = false;
				return;
			}
			if (isLayerExist(element.value, target)) {
				ownerDocument.removeEventListener("click", handleClickRef.value);
				isPointerInsideDOMTree.value = false;
				return;
			}
			if (event.target && !isPointerInsideDOMTree.value) {
				const eventDetail = { originalEvent: event };
				function handleAndDispatchPointerDownOutsideEvent() {
					handleAndDispatchCustomEvent(POINTER_DOWN_OUTSIDE, onPointerDownOutside, eventDetail);
				}
				/**
				* On touch devices, we need to wait for a click event because browsers implement
				* a ~350ms delay between the time the user stops touching the display and when the
				* browser executes events. We need to ensure we don't reactivate pointer-events within
				* this timeframe otherwise the browser may execute events that should have been prevented.
				*
				* Additionally, this also lets us deal automatically with cancellations when a click event
				* isn't raised because the page was considered scrolled/drag-scrolled, long-pressed, etc.
				*
				* This is why we also continuously remove the previous listener, because we cannot be
				* certain that it was raised, and therefore cleaned-up.
				*/
				if (event.pointerType === "touch") {
					ownerDocument.removeEventListener("click", handleClickRef.value);
					handleClickRef.value = () => {
						handleAndDispatchPointerDownOutsideEvent();
						endTouchPress();
					};
					ownerDocument.addEventListener("click", handleClickRef.value, { once: true });
					isTouchPressPending = true;
					removeStoppedClickListener();
					let timerId$1;
					const handleClickCapture = () => {
						window.clearTimeout(timerId$1);
						timerId$1 = window.setTimeout(endTouchPress);
					};
					ownerDocument.addEventListener("click", handleClickCapture, true);
					removeStoppedClickListener = () => {
						window.clearTimeout(timerId$1);
						ownerDocument.removeEventListener("click", handleClickCapture, true);
						removeStoppedClickListener = () => {};
					};
				} else handleAndDispatchPointerDownOutsideEvent();
			} else ownerDocument.removeEventListener("click", handleClickRef.value);
			isPointerInsideDOMTree.value = false;
		};
		/**
		* if this hook executes in a component that mounts via a `pointerdown` event, the event
		* would bubble up to the document and trigger a `pointerDownOutside` event. We avoid
		* this by delaying the event listener registration on the document.
		* This is how the DOM works, ie:
		* ```
		* button.addEventListener('pointerdown', () => {
		*   console.log('I will log');
		*   document.addEventListener('pointerdown', () => {
		*     console.log('I will also log');
		*   })
		* });
		*/
		const timerId = window.setTimeout(() => {
			ownerDocument.addEventListener("pointerdown", handlePointerDownCapture, true);
			ownerDocument.addEventListener("pointerdown", handlePointerDown);
			ownerDocument.addEventListener("pointercancel", handlePointerCancel, true);
		}, 0);
		cleanupFn(() => {
			window.clearTimeout(timerId);
			ownerDocument.removeEventListener("pointerdown", handlePointerDownCapture, true);
			ownerDocument.removeEventListener("pointerdown", handlePointerDown);
			ownerDocument.removeEventListener("pointercancel", handlePointerCancel, true);
			ownerDocument.removeEventListener("click", handleClickRef.value);
			isTouchPressPending = false;
			heldUntilTouchPressEnds = [];
			removeStoppedClickListener();
		});
	});
	return {
		onPointerDownCapture: () => {
			if (!toValue(enabled)) return;
			isPointerInsideDOMTree.value = true;
		},
		runAfterTouchPress
	};
}
/**
* Listens for when focus happens outside a DOM subtree.
* Returns props to pass to the root (node) of the subtree we want to check.
*/
function useFocusOutside(onFocusOutside, element, enabled = true) {
	const isFocusInsideDOMTree = ref(false);
	watchEffect((cleanupFn) => {
		if (!isClient || !toValue(enabled)) return;
		const ownerDocument = element?.value?.ownerDocument ?? globalThis.document;
		const handleFocus = async (event) => {
			if (!element?.value) return;
			await nextTick();
			await nextTick();
			const target = event.target;
			if (!element.value || !target || isLayerExist(element.value, target)) return;
			if (event.target && !isFocusInsideDOMTree.value) handleAndDispatchCustomEvent(FOCUS_OUTSIDE, onFocusOutside, { originalEvent: event });
		};
		ownerDocument.addEventListener("focusin", handleFocus);
		cleanupFn(() => ownerDocument.removeEventListener("focusin", handleFocus));
	});
	return {
		onFocusCapture: () => {
			if (!toValue(enabled)) return;
			isFocusInsideDOMTree.value = true;
		},
		onBlurCapture: () => {
			if (!toValue(enabled)) return;
			isFocusInsideDOMTree.value = false;
		}
	};
}
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/DismissableLayer/DismissableLayer.js
var DismissableLayer_default = /* @__PURE__ */ defineComponent({
	__name: "DismissableLayer",
	props: {
		disableOutsidePointerEvents: {
			type: Boolean,
			required: false,
			default: false
		},
		asChild: {
			type: Boolean,
			required: false
		},
		as: {
			type: [
				String,
				Object,
				Function
			],
			required: false
		},
		present: {
			type: Boolean,
			required: false,
			default: true
		},
		exiting: {
			type: Boolean,
			required: false,
			default: false
		}
	},
	emits: [
		"escapeKeyDown",
		"pointerDownOutside",
		"focusOutside",
		"interactOutside",
		"dismiss"
	],
	setup(__props, { emit: __emit }) {
		const props = __props;
		const emits = __emit;
		const isActive = computed(() => props.present && !props.exiting);
		const { forwardRef, currentElement: layerElement } = useForwardExpose();
		const ownerDocument = computed(() => layerElement.value?.ownerDocument ?? globalThis.document);
		const layers = computed(() => context.layersRoot);
		const index = computed(() => {
			return layerElement.value ? Array.from(layers.value).indexOf(layerElement.value) : -1;
		});
		const isBodyPointerEventsDisabled = computed(() => {
			return context.layersWithOutsidePointerEventsDisabled.size > 0;
		});
		const isPointerEventsEnabled = computed(() => {
			const localLayers = Array.from(layers.value);
			const [highestLayerWithOutsidePointerEventsDisabled] = localLayers.filter((layer) => context.layersWithOutsidePointerEventsDisabled.has(layer)).slice(-1);
			const highestLayerWithOutsidePointerEventsDisabledIndex = localLayers.indexOf(highestLayerWithOutsidePointerEventsDisabled);
			return index.value >= highestLayerWithOutsidePointerEventsDisabledIndex;
		});
		const pointerDownOutside = usePointerDownOutside(async (event) => {
			const isPointerDownOnBranch = [...context.branches].some((branch) => branch?.contains(event.target));
			if (!isActive.value || isPointerDownOnBranch) return;
			emits("pointerDownOutside", event);
			emits("interactOutside", event);
			await nextTick();
			if (!event.defaultPrevented) emits("dismiss");
		}, layerElement, () => isActive.value, () => isPointerEventsEnabled.value);
		const focusOutside = useFocusOutside((event) => pointerDownOutside.runAfterTouchPress(() => {
			const isFocusInBranch = [...context.branches].some((branch) => branch?.contains(event.target));
			if (!isActive.value || isFocusInBranch) return;
			emits("focusOutside", event);
			emits("interactOutside", event);
			if (!event.defaultPrevented) emits("dismiss");
		}), layerElement);
		onKeyStroke("Escape", (event) => {
			if (!isActive.value) return;
			if (!(index.value === layers.value.size - 1)) return;
			emits("escapeKeyDown", event);
			if (!event.defaultPrevented) emits("dismiss");
		}, { target: () => ownerDocument.value?.defaultView ?? globalThis.window });
		watch([
			layerElement,
			() => props.disableOutsidePointerEvents,
			() => props.present
		], ([element, disableOutsidePointerEvents, present], _, onCleanup) => {
			if (!element || !present) return;
			if (disableOutsidePointerEvents) {
				const doc = element.ownerDocument;
				acquireBodyPointerEvents(doc, element);
				context.layersWithOutsidePointerEventsDisabled.add(element);
				onCleanup(() => {
					context.layersWithOutsidePointerEventsDisabled.delete(element);
					releaseBodyPointerEvents(doc, element);
				});
			}
		}, { immediate: true });
		watch([layerElement, isActive], ([element, active], _, onCleanup) => {
			if (!element || !active) return;
			layers.value.add(element);
			onCleanup(() => {
				layers.value.delete(element);
			});
		}, { immediate: true });
		watchEffect((cleanupFn) => {
			cleanupFn(() => {
				if (!layerElement.value) return;
				layers.value.delete(layerElement.value);
				context.layersWithOutsidePointerEventsDisabled.delete(layerElement.value);
			});
		});
		return (_ctx, _cache) => {
			return openBlock(), createBlock(unref(Primitive), {
				ref: unref(forwardRef),
				"as-child": __props.asChild,
				as: __props.as,
				"data-dismissable-layer": "",
				style: normalizeStyle({ pointerEvents: isBodyPointerEventsDisabled.value ? isPointerEventsEnabled.value ? "auto" : "none" : void 0 }),
				onFocusCapture: unref(focusOutside).onFocusCapture,
				onBlurCapture: unref(focusOutside).onBlurCapture,
				onPointerdownCapture: unref(pointerDownOutside).onPointerDownCapture
			}, {
				default: withCtx(() => [renderSlot(_ctx.$slots, "default")]),
				_: 3
			}, 8, [
				"as-child",
				"as",
				"style",
				"onFocusCapture",
				"onBlurCapture",
				"onPointerdownCapture"
			]);
		};
	}
});
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/FocusScope/stack.js
var useFocusStackState = createGlobalState(() => {
	return ref([]);
});
function createFocusScopesStack() {
	/** A stack of focus scopes, with the active one at the top */
	const stack = useFocusStackState();
	return {
		add(focusScope) {
			const activeFocusScope = stack.value[0];
			if (focusScope !== activeFocusScope) activeFocusScope?.pause();
			stack.value = arrayRemove(stack.value, focusScope);
			stack.value.unshift(focusScope);
			focusScope.resume();
		},
		remove(focusScope) {
			stack.value = arrayRemove(stack.value, focusScope);
			stack.value[0]?.resume();
		}
	};
}
function arrayRemove(array, item) {
	const updatedArray = [...array];
	const index = updatedArray.indexOf(item);
	if (index !== -1) updatedArray.splice(index, 1);
	return updatedArray;
}
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/FocusScope/FocusScope.js
var FOCUS_SCOPE_NODE_KEY = Symbol("FocusScopeNode");
var FocusScope_default = /* @__PURE__ */ defineComponent({
	__name: "FocusScope",
	props: {
		loop: {
			type: Boolean,
			required: false,
			default: false
		},
		trapped: {
			type: Boolean,
			required: false,
			default: false
		},
		present: {
			type: Boolean,
			required: false,
			default: true
		},
		asChild: {
			type: Boolean,
			required: false
		},
		as: {
			type: [
				String,
				Object,
				Function
			],
			required: false
		}
	},
	emits: ["mountAutoFocus", "unmountAutoFocus"],
	setup(__props, { emit: __emit }) {
		const props = __props;
		const emits = __emit;
		const { currentRef, currentElement } = useForwardExpose();
		const lastFocusedElementRef = ref(null);
		const focusScopesStack = createFocusScopesStack();
		const scopeNode = { parent: inject(FOCUS_SCOPE_NODE_KEY, void 0) };
		provide(FOCUS_SCOPE_NODE_KEY, scopeNode);
		watch(currentElement, (container) => {
			if (container) focusScopeNodes.set(container, scopeNode);
		}, { immediate: true });
		const focusScope = /*#__PURE__*/ reactive({
			paused: false,
			pause() {
				this.paused = true;
			},
			resume() {
				this.paused = false;
				recoverRemovedFocus();
			}
		});
		function recoverRemovedFocus() {
			const container = currentElement.value;
			const lastFocusedElement = lastFocusedElementRef.value;
			if (!props.trapped || focusScope.paused || !container || lastFocusedElement === null) return;
			const activeElement = getActiveElement();
			if (activeElement && containsComposed(container, activeElement)) {
				lastFocusedElementRef.value = activeElement;
				return;
			}
			if (!container.contains(lastFocusedElement)) focus(container);
		}
		watchEffect((cleanupFn) => {
			if (!isClient) return;
			const container = currentElement.value;
			if (!props.trapped) return;
			const ownerDocument = container?.ownerDocument ?? document;
			const root = container ? container.getRootNode() : ownerDocument;
			function handleFocusIn(event) {
				if (focusScope.paused || !container) return;
				const target = event.target;
				if (container.contains(target)) lastFocusedElementRef.value = target;
				else focus(lastFocusedElementRef.value, { select: true });
			}
			function handleFocusOut(event) {
				if (focusScope.paused || !container) return;
				const relatedTarget = event.relatedTarget;
				if (relatedTarget === null) return;
				if (!container.contains(relatedTarget)) focus(lastFocusedElementRef.value, { select: true });
			}
			function handleMutations(mutations) {
				if (mutations.some((m) => m.removedNodes.length > 0)) recoverRemovedFocus();
			}
			function handleDocumentFocusIn(event) {
				if (focusScope.paused || !container) return;
				const target = event.composedPath()[0];
				if (!containsComposed(container, target)) focus(lastFocusedElementRef.value, { select: true });
			}
			root.addEventListener("focusin", handleFocusIn);
			root.addEventListener("focusout", handleFocusOut);
			if (root !== ownerDocument) ownerDocument.addEventListener("focusin", handleDocumentFocusIn);
			const mutationObserver = new MutationObserver(handleMutations);
			if (container) mutationObserver.observe(container, {
				childList: true,
				subtree: true
			});
			cleanupFn(() => {
				root.removeEventListener("focusin", handleFocusIn);
				root.removeEventListener("focusout", handleFocusOut);
				if (root !== ownerDocument) ownerDocument.removeEventListener("focusin", handleDocumentFocusIn);
				mutationObserver.disconnect();
			});
		});
		function dispatchMountAutoFocus(container, previouslyFocusedElement) {
			const mountEvent = new CustomEvent(AUTOFOCUS_ON_MOUNT, EVENT_OPTIONS);
			const handleMountAutoFocus = (ev) => emits("mountAutoFocus", ev);
			container.addEventListener(AUTOFOCUS_ON_MOUNT, handleMountAutoFocus);
			container.dispatchEvent(mountEvent);
			container.removeEventListener(AUTOFOCUS_ON_MOUNT, handleMountAutoFocus);
			if (!mountEvent.defaultPrevented) {
				focusFirst(getTabbableCandidates(container), { select: true });
				if (getActiveElement() === previouslyFocusedElement) focus(container);
			}
		}
		watchEffect(async (cleanupFn) => {
			const container = currentElement.value;
			let isStale = false;
			cleanupFn(() => {
				isStale = true;
			});
			await nextTick();
			if (!container || isStale) return;
			if (props.present !== false) focusScopesStack.add(focusScope);
			const previouslyFocusedElement = getActiveElement();
			if (!container.contains(previouslyFocusedElement) && props.present !== false) dispatchMountAutoFocus(container, previouslyFocusedElement);
			cleanupFn(() => {
				const unmountEvent = new CustomEvent(AUTOFOCUS_ON_UNMOUNT, EVENT_OPTIONS);
				const unmountEventHandler = (ev) => {
					emits("unmountAutoFocus", ev);
				};
				container.addEventListener(AUTOFOCUS_ON_UNMOUNT, unmountEventHandler);
				scopeNode.focusLeftAtUnmount = hasFocusLeftScope(container);
				container.dispatchEvent(unmountEvent);
				container.setAttribute("data-focus-scope-unmounting", "");
				setTimeout(() => {
					if (!unmountEvent.defaultPrevented && !hasFocusLeftScope(container)) focus(previouslyFocusedElement ?? document.body, { select: true });
					container.removeEventListener(AUTOFOCUS_ON_UNMOUNT, unmountEventHandler);
					focusScopesStack.remove(focusScope);
					container.removeAttribute("data-focus-scope-unmounting");
					scopeNode.focusLeftAtUnmount = void 0;
				}, 0);
			});
		});
		watch(() => props.present, async (present, prevPresent) => {
			if (!isClient) return;
			if (present === false && prevPresent === true) {
				focusScopesStack.remove(focusScope);
				return;
			}
			if (present !== true || prevPresent !== false) return;
			focusScopesStack.add(focusScope);
			await nextTick();
			const container = currentElement.value;
			if (!container) return;
			const previouslyFocusedElement = getActiveElement();
			if (!container.contains(previouslyFocusedElement)) dispatchMountAutoFocus(container, previouslyFocusedElement);
		});
		function handleKeyDown(event) {
			if (!props.loop && !props.trapped) return;
			if (focusScope.paused) return;
			const isTabKey = event.key === "Tab" && !event.altKey && !event.ctrlKey && !event.metaKey;
			const focusedElement = getActiveElement();
			if (isTabKey && focusedElement) {
				const container = event.currentTarget;
				const candidates = getTabbableCandidates(container);
				const [first, last] = getTabbableEdges(container, candidates);
				if (!(first && last)) {
					if (focusedElement === container) event.preventDefault();
				} else if (!findVisible(getTabStopsAfter(event.shiftKey ? [...candidates].reverse() : candidates, focusedElement), container)) {
					event.preventDefault();
					if (props.loop) focus(event.shiftKey ? last : first, { select: true });
				}
			}
		}
		return (_ctx, _cache) => {
			return openBlock(), createBlock(unref(Primitive), {
				ref_key: "currentRef",
				ref: currentRef,
				tabindex: "-1",
				"as-child": __props.asChild,
				as: __props.as,
				onKeydown: handleKeyDown
			}, {
				default: withCtx(() => [renderSlot(_ctx.$slots, "default")]),
				_: 3
			}, 8, ["as-child", "as"]);
		};
	}
});
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/Menu/utils.js
var SELECTION_KEYS = ["Enter", " "];
var FIRST_KEYS = [
	"ArrowDown",
	"PageUp",
	"Home"
];
var LAST_KEYS = [
	"ArrowUp",
	"PageDown",
	"End"
];
[...FIRST_KEYS, ...LAST_KEYS];
[...SELECTION_KEYS], [...SELECTION_KEYS];
function getOpenState(open) {
	return open ? "open" : "closed";
}
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/Dialog/utils.js
var DEFAULT_TITLE_NAME = "DialogTitle";
var DEFAULT_CONTENT_NAME = "DialogContent";
function useWarning({ titleName = DEFAULT_TITLE_NAME, contentName = DEFAULT_CONTENT_NAME, componentLink = "dialog.html#title", ids, contentElement }) {
	const TITLE_MESSAGE = `Warning: \`${contentName}\` requires a \`${titleName}\` for the component to be accessible for screen reader users.

If you want to hide the \`${titleName}\`, you can wrap it with our VisuallyHidden component.

For more information, see https://www.reka-ui.com/docs/components/${componentLink}`;
	const DESCRIPTION_MESSAGE = `Warning: Missing \`Description\` or \`aria-describedby="undefined"\` for ${contentName}.`;
	onMounted(() => {
		const { titleId, descriptionId } = ids;
		if (!document.getElementById(titleId)) console.warn(TITLE_MESSAGE);
		const describedById = contentElement.value?.getAttribute("aria-describedby");
		if (descriptionId && describedById) {
			if (!document.getElementById(descriptionId)) console.warn(DESCRIPTION_MESSAGE);
		}
	});
}
/**
* The element that had focus when each dialog opened, keyed by its root context.
*/
var focusedBeforeOpen = /* @__PURE__ */ new WeakMap();
var pressedToOpen = /* @__PURE__ */ new WeakSet();
/**
* Records the pressed `DialogTrigger` as where focus returns. The press may not
* have focused it: focus can be held in another dialog's trap, or the press is a
* scripted `click()`. @internal
*/
function recordTriggerPress(rootContext, trigger) {
	focusedBeforeOpen.set(rootContext, trigger);
	pressedToOpen.add(rootContext);
	setTimeout(() => pressedToOpen.delete(rootContext));
}
/**
* Records the element focused as the dialog opens (not `<body>`), unless a trigger
* press opened it. @internal
*/
function recordFocusBeforeOpen(rootContext, content) {
	if (pressedToOpen.delete(rootContext)) return;
	const active = getActiveElement();
	if (active && content && containsComposed(content, active)) return;
	focusedBeforeOpen.set(rootContext, active && active !== active.ownerDocument.body ? active : null);
}
/** The element focused before the dialog opened, if any. @internal */
function getFocusedBeforeOpen(rootContext) {
	return focusedBeforeOpen.get(rootContext) ?? void 0;
}
/**
* Where focus returns on close: the element focused before the dialog opened,
* else the trigger, skipping one that has left the DOM. @internal
*/
function getReturnFocusElement(rootContext) {
	return [getFocusedBeforeOpen(rootContext), rootContext.triggerElement.value].find((element) => element?.isConnected);
}
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/Dialog/DialogContentImpl.js
var DialogContentImpl_default = /* @__PURE__ */ defineComponent({
	__name: "DialogContentImpl",
	props: {
		forceMount: {
			type: Boolean,
			required: false
		},
		trapFocus: {
			type: Boolean,
			required: false
		},
		disableOutsidePointerEvents: {
			type: Boolean,
			required: false
		},
		asChild: {
			type: Boolean,
			required: false
		},
		as: {
			type: [
				String,
				Object,
				Function
			],
			required: false
		},
		present: {
			type: Boolean,
			required: false
		}
	},
	emits: [
		"escapeKeyDown",
		"pointerDownOutside",
		"focusOutside",
		"interactOutside",
		"openAutoFocus",
		"closeAutoFocus"
	],
	setup(__props, { emit: __emit }) {
		const props = __props;
		const emits = __emit;
		const rootContext = injectDialogRootContext();
		const { forwardRef, currentElement: contentElement } = useForwardExpose();
		useContentId(rootContext, contentElement);
		useContentMounted(rootContext, contentElement);
		rootContext.titleId ||= useId$1(void 0, "reka-dialog-title");
		rootContext.descriptionId ||= useId$1(void 0, "reka-dialog-description");
		onMounted(() => {
			rootContext.contentElement = contentElement;
		});
		watch(rootContext.open, (open) => {
			if (open && isClient) recordFocusBeforeOpen(rootContext, contentElement.value);
		}, {
			immediate: true,
			flush: "sync"
		});
		onUnmounted(() => {
			if (rootContext.contentElement === contentElement) rootContext.contentElement = shallowRef();
		});
		if (process.env.NODE_ENV !== "production") useWarning({
			titleName: "DialogTitle",
			contentName: "DialogContent",
			componentLink: "dialog.html#title",
			ids: rootContext,
			contentElement
		});
		return (_ctx, _cache) => {
			return openBlock(), createBlock(unref(FocusScope_default), {
				"as-child": "",
				loop: "",
				trapped: props.trapFocus,
				present: props.present,
				onMountAutoFocus: _cache[5] || (_cache[5] = ($event) => emits("openAutoFocus", $event)),
				onUnmountAutoFocus: _cache[6] || (_cache[6] = ($event) => emits("closeAutoFocus", $event))
			}, {
				default: withCtx(() => [createVNode(unref(DismissableLayer_default), mergeProps({
					id: unref(rootContext).contentId,
					ref: unref(forwardRef),
					as: __props.as,
					"as-child": __props.asChild,
					present: unref(rootContext).open.value && props.present,
					"disable-outside-pointer-events": __props.disableOutsidePointerEvents,
					role: "dialog",
					"aria-describedby": unref(rootContext).descriptionId,
					"aria-labelledby": unref(rootContext).titleId,
					"data-state": unref(getOpenState)(unref(rootContext).open.value),
					"data-nested-dialog-open": unref(rootContext).nestedOpenDialogCount.value > 0 ? "" : void 0,
					style: { "--nested-dialogs": unref(rootContext).nestedOpenDialogCount.value }
				}, _ctx.$attrs, {
					onDismiss: _cache[0] || (_cache[0] = ($event) => unref(rootContext).onOpenChange(false)),
					onEscapeKeyDown: _cache[1] || (_cache[1] = ($event) => emits("escapeKeyDown", $event)),
					onFocusOutside: _cache[2] || (_cache[2] = ($event) => emits("focusOutside", $event)),
					onInteractOutside: _cache[3] || (_cache[3] = ($event) => emits("interactOutside", $event)),
					onPointerDownOutside: _cache[4] || (_cache[4] = ($event) => emits("pointerDownOutside", $event))
				}), {
					default: withCtx(() => [renderSlot(_ctx.$slots, "default")]),
					_: 3
				}, 16, [
					"id",
					"as",
					"as-child",
					"present",
					"disable-outside-pointer-events",
					"aria-describedby",
					"aria-labelledby",
					"data-state",
					"data-nested-dialog-open",
					"style"
				])]),
				_: 3
			}, 8, ["trapped", "present"]);
		};
	}
});
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/Dialog/DialogContentModal.js
var DialogContentModal_default = /* @__PURE__ */ defineComponent({
	__name: "DialogContentModal",
	props: {
		forceMount: {
			type: Boolean,
			required: false
		},
		trapFocus: {
			type: Boolean,
			required: false
		},
		disableOutsidePointerEvents: {
			type: Boolean,
			required: false,
			default: true
		},
		asChild: {
			type: Boolean,
			required: false
		},
		as: {
			type: [
				String,
				Object,
				Function
			],
			required: false
		},
		present: {
			type: Boolean,
			required: true
		}
	},
	emits: [
		"escapeKeyDown",
		"pointerDownOutside",
		"focusOutside",
		"interactOutside",
		"openAutoFocus",
		"closeAutoFocus"
	],
	setup(__props, { emit: __emit }) {
		const props = __props;
		const emits = __emit;
		const rootContext = injectDialogRootContext();
		const scrollLocked = useBodyScrollLock(false);
		watch([
			() => props.present,
			rootContext.overlayPresent,
			rootContext.open
		], ([present, overlayPresent, open]) => {
			if (!present) scrollLocked.value = false;
			else if (overlayPresent) scrollLocked.value = true;
			else if (open) scrollLocked.value = false;
		}, {
			immediate: true,
			flush: "post"
		});
		const emitsAsProps = useEmitAsProps(emits);
		const { forwardRef, currentElement } = useForwardExpose();
		useHideOthers(computed(() => rootContext.open.value && props.present ? currentElement.value : void 0));
		const forwardedProps = computed(() => {
			const { present: _, ...rest } = props;
			return rest;
		});
		watch(() => props.present, (isPresent, wasPresent) => {
			if (!isPresent && wasPresent && !hasFocusLeftScope(rootContext.contentElement.value ?? null)) getReturnFocusElement(rootContext)?.focus();
		});
		return (_ctx, _cache) => {
			return openBlock(), createBlock(DialogContentImpl_default, mergeProps({
				...forwardedProps.value,
				...unref(emitsAsProps)
			}, {
				ref: unref(forwardRef),
				present: __props.present,
				"trap-focus": unref(rootContext).open.value,
				"disable-outside-pointer-events": props.disableOutsidePointerEvents,
				onCloseAutoFocus: _cache[0] || (_cache[0] = (event) => {
					if (!event.defaultPrevented) {
						event.preventDefault();
						if (!unref(hasFocusLeftScope)(event.target)) unref(getReturnFocusElement)(unref(rootContext))?.focus();
					}
				}),
				onPointerDownOutside: _cache[1] || (_cache[1] = (event) => {
					const originalEvent = event.detail.originalEvent;
					const ctrlLeftClick = originalEvent.button === 0 && originalEvent.ctrlKey === true;
					if (originalEvent.button === 2 || ctrlLeftClick) event.preventDefault();
				}),
				onFocusOutside: _cache[2] || (_cache[2] = (event) => {
					event.preventDefault();
				})
			}), {
				default: withCtx(() => [renderSlot(_ctx.$slots, "default")]),
				_: 3
			}, 16, [
				"present",
				"trap-focus",
				"disable-outside-pointer-events"
			]);
		};
	}
});
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/Dialog/DialogContentNonModal.js
var DialogContentNonModal_default = /* @__PURE__ */ defineComponent({
	__name: "DialogContentNonModal",
	props: {
		forceMount: {
			type: Boolean,
			required: false
		},
		trapFocus: {
			type: Boolean,
			required: false
		},
		disableOutsidePointerEvents: {
			type: Boolean,
			required: false
		},
		asChild: {
			type: Boolean,
			required: false
		},
		as: {
			type: [
				String,
				Object,
				Function
			],
			required: false
		},
		present: {
			type: Boolean,
			required: true
		}
	},
	emits: [
		"escapeKeyDown",
		"pointerDownOutside",
		"focusOutside",
		"interactOutside",
		"openAutoFocus",
		"closeAutoFocus"
	],
	setup(__props, { emit: __emit }) {
		const props = __props;
		const emitsAsProps = useEmitAsProps(__emit);
		useForwardExpose();
		const rootContext = injectDialogRootContext();
		const hasInteractedOutsideRef = ref(false);
		const hasPointerDownOutsideRef = ref(false);
		const forwardedProps = computed(() => {
			const { present: _, ...rest } = props;
			return rest;
		});
		watch(() => props.present, (isPresent, wasPresent) => {
			if (!isPresent && wasPresent) {
				if (!hasInteractedOutsideRef.value && !hasFocusLeftScope(rootContext.contentElement.value ?? null)) getReturnFocusElement(rootContext)?.focus();
				hasInteractedOutsideRef.value = false;
				hasPointerDownOutsideRef.value = false;
			}
		});
		return (_ctx, _cache) => {
			return openBlock(), createBlock(DialogContentImpl_default, mergeProps({
				...forwardedProps.value,
				...unref(emitsAsProps)
			}, {
				present: __props.present,
				"trap-focus": false,
				"disable-outside-pointer-events": false,
				onCloseAutoFocus: _cache[0] || (_cache[0] = (event) => {
					if (!event.defaultPrevented) {
						if (!hasInteractedOutsideRef.value && !unref(hasFocusLeftScope)(event.target)) unref(getReturnFocusElement)(unref(rootContext))?.focus();
						event.preventDefault();
					}
					hasInteractedOutsideRef.value = false;
					hasPointerDownOutsideRef.value = false;
				}),
				onInteractOutside: _cache[1] || (_cache[1] = (event) => {
					if (!event.defaultPrevented) {
						hasInteractedOutsideRef.value = true;
						if (event.detail.originalEvent.type === "pointerdown") hasPointerDownOutsideRef.value = true;
					}
					const target = event.target;
					if ([unref(rootContext).triggerElement.value, unref(getFocusedBeforeOpen)(unref(rootContext))].some((element) => element?.contains(target))) event.preventDefault();
					if (event.detail.originalEvent.type === "focusin" && hasPointerDownOutsideRef.value) event.preventDefault();
				})
			}), {
				default: withCtx(() => [renderSlot(_ctx.$slots, "default")]),
				_: 3
			}, 16, ["present"]);
		};
	}
});
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/Dialog/DialogContent.js
var DialogContent_default$1 = /* @__PURE__ */ defineComponent({
	__name: "DialogContent",
	props: {
		forceMount: {
			type: Boolean,
			required: false
		},
		disableOutsidePointerEvents: {
			type: Boolean,
			required: false,
			default: void 0
		},
		asChild: {
			type: Boolean,
			required: false
		},
		as: {
			type: [
				String,
				Object,
				Function
			],
			required: false
		}
	},
	emits: [
		"escapeKeyDown",
		"pointerDownOutside",
		"focusOutside",
		"interactOutside",
		"openAutoFocus",
		"closeAutoFocus"
	],
	setup(__props, { emit: __emit }) {
		const props = __props;
		const emits = __emit;
		const rootContext = injectDialogRootContext();
		const emitsAsProps = useEmitAsProps(emits);
		const { forwardRef } = useForwardExpose();
		const staysMounted = computed(() => props.forceMount || !rootContext.unmountOnHide.value);
		const hidesWhenClosed = computed(() => !props.forceMount && !rootContext.unmountOnHide.value);
		const keptArg = computed(() => hidesWhenClosed.value ? "kept" : null);
		const contentComponent = computed(() => rootContext.modal.value ? DialogContentModal_default : DialogContentNonModal_default);
		return (_ctx, _cache) => {
			return openBlock(), createBlock(unref(Presence_default), {
				present: unref(rootContext).open.value,
				"force-mount": staysMounted.value
			}, {
				default: withCtx(({ present }) => [withDirectives((openBlock(), createBlock(resolveDynamicComponent(contentComponent.value), mergeProps({
					ref: unref(forwardRef),
					present: staysMounted.value ? present : true
				}, {
					...props,
					...unref(emitsAsProps),
					..._ctx.$attrs
				}), {
					default: withCtx(() => [renderSlot(_ctx.$slots, "default")]),
					_: 3
				}, 16, ["present"])), [[
					unref(vShowWhenKept),
					hidesWhenClosed.value ? present : true,
					keptArg.value
				]])]),
				_: 3
			}, 8, ["present", "force-mount"]);
		};
	}
});
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/Dialog/DialogDescription.js
var DialogDescription_default$1 = /* @__PURE__ */ defineComponent({
	__name: "DialogDescription",
	props: {
		asChild: {
			type: Boolean,
			required: false
		},
		as: {
			type: [
				String,
				Object,
				Function
			],
			required: false,
			default: "p"
		}
	},
	setup(__props) {
		const props = __props;
		useForwardExpose();
		const rootContext = injectDialogRootContext();
		claimReferencedId(rootContext, "descriptionId");
		return (_ctx, _cache) => {
			return openBlock(), createBlock(unref(Primitive), mergeProps(props, { id: unref(rootContext).descriptionId }), {
				default: withCtx(() => [renderSlot(_ctx.$slots, "default")]),
				_: 3
			}, 16, ["id"]);
		};
	}
});
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/Dialog/DialogOverlayImpl.js
var DialogOverlayImpl_default = /* @__PURE__ */ defineComponent({
	__name: "DialogOverlayImpl",
	props: {
		asChild: {
			type: Boolean,
			required: false
		},
		as: {
			type: [
				String,
				Object,
				Function
			],
			required: false
		},
		present: {
			type: Boolean,
			required: false,
			default: true
		}
	},
	setup(__props) {
		const props = __props;
		const rootContext = injectDialogRootContext();
		const scrollLocked = useBodyScrollLock(props.present);
		watch(() => props.present, (val) => scrollLocked.value = val);
		watch(() => props.present || rootContext.open.value, (val) => rootContext.overlayPresent.value = val, { immediate: true });
		onBeforeUnmount(() => rootContext.overlayPresent.value = false);
		useForwardExpose();
		return (_ctx, _cache) => {
			return openBlock(), createBlock(unref(Primitive), {
				as: __props.as,
				"as-child": __props.asChild,
				"data-state": unref(rootContext).open.value ? "open" : "closed",
				style: { "pointer-events": "auto" },
				onPointerdown: _cache[0] || (_cache[0] = withModifiers(() => {}, [
					"left",
					"self",
					"prevent"
				]))
			}, {
				default: withCtx(() => [renderSlot(_ctx.$slots, "default")]),
				_: 3
			}, 8, [
				"as",
				"as-child",
				"data-state"
			]);
		};
	}
});
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/Dialog/DialogOverlay.js
var DialogOverlay_default$1 = /* @__PURE__ */ defineComponent({
	__name: "DialogOverlay",
	props: {
		forceMount: {
			type: Boolean,
			required: false
		},
		asChild: {
			type: Boolean,
			required: false
		},
		as: {
			type: [
				String,
				Object,
				Function
			],
			required: false
		}
	},
	setup(__props) {
		const props = __props;
		const rootContext = injectDialogRootContext();
		const { forwardRef } = useForwardExpose();
		const staysMounted = computed(() => props.forceMount || !rootContext.unmountOnHide.value);
		return (_ctx, _cache) => {
			return unref(rootContext)?.modal.value ? (openBlock(), createBlock(unref(Presence_default), {
				key: 0,
				present: unref(rootContext).open.value,
				"force-mount": staysMounted.value
			}, {
				default: withCtx(({ present }) => [withDirectives(createVNode(DialogOverlayImpl_default, mergeProps(_ctx.$attrs, {
					ref: unref(forwardRef),
					as: __props.as,
					"as-child": __props.asChild,
					present: staysMounted.value ? present : true
				}), {
					default: withCtx(() => [renderSlot(_ctx.$slots, "default")]),
					_: 3
				}, 16, [
					"as",
					"as-child",
					"present"
				]), [[vShow, __props.forceMount || unref(rootContext).unmountOnHide.value || present]])]),
				_: 3
			}, 8, ["present", "force-mount"])) : createCommentVNode("v-if", true);
		};
	}
});
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/Teleport/Teleport.js
var Teleport_default = /* @__PURE__ */ defineComponent({
	__name: "Teleport",
	props: {
		to: {
			type: null,
			required: false
		},
		disabled: {
			type: Boolean,
			required: false
		},
		defer: {
			type: Boolean,
			required: false
		},
		forceMount: {
			type: Boolean,
			required: false
		}
	},
	setup(__props) {
		const props = __props;
		const configContext = injectConfigProviderContext({});
		const target = computed(() => props.to ?? configContext.teleportTo?.value ?? "body");
		const isMounted = useMounted();
		useAgentRegistration("portal", props, props);
		return (_ctx, _cache) => {
			return unref(isMounted) || __props.forceMount ? (openBlock(), createBlock(Teleport, {
				key: 0,
				to: target.value,
				disabled: __props.disabled,
				defer: __props.defer
			}, [renderSlot(_ctx.$slots, "default")], 8, [
				"to",
				"disabled",
				"defer"
			])) : createCommentVNode("v-if", true);
		};
	}
});
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/Dialog/DialogPortal.js
var DialogPortal_default = /* @__PURE__ */ defineComponent({
	__name: "DialogPortal",
	props: {
		to: {
			type: null,
			required: false
		},
		disabled: {
			type: Boolean,
			required: false
		},
		defer: {
			type: Boolean,
			required: false
		},
		forceMount: {
			type: Boolean,
			required: false
		}
	},
	setup(__props) {
		const props = __props;
		return (_ctx, _cache) => {
			return openBlock(), createBlock(unref(Teleport_default), normalizeProps(guardReactiveProps(props)), {
				default: withCtx(() => [renderSlot(_ctx.$slots, "default")]),
				_: 3
			}, 16);
		};
	}
});
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/Dialog/DialogTitle.js
var DialogTitle_default$1 = /* @__PURE__ */ defineComponent({
	__name: "DialogTitle",
	props: {
		asChild: {
			type: Boolean,
			required: false
		},
		as: {
			type: [
				String,
				Object,
				Function
			],
			required: false,
			default: "h2"
		}
	},
	setup(__props) {
		const props = __props;
		const rootContext = injectDialogRootContext();
		claimReferencedId(rootContext, "titleId");
		useForwardExpose();
		return (_ctx, _cache) => {
			return openBlock(), createBlock(unref(Primitive), mergeProps(props, { id: unref(rootContext).titleId }), {
				default: withCtx(() => [renderSlot(_ctx.$slots, "default")]),
				_: 3
			}, 16, ["id"]);
		};
	}
});
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/Dialog/DialogTrigger.js
var DialogTrigger_default$1 = /* @__PURE__ */ defineComponent({
	__name: "DialogTrigger",
	props: {
		asChild: {
			type: Boolean,
			required: false
		},
		as: {
			type: [
				String,
				Object,
				Function
			],
			required: false,
			default: "button"
		}
	},
	setup(__props) {
		const props = __props;
		const rootContext = injectDialogRootContext();
		const { forwardRef, currentElement } = useForwardExpose();
		rootContext.contentId ||= useId$1(void 0, "reka-dialog-content");
		const contentId = useRenderedContentId(rootContext);
		onMounted(() => {
			rootContext.triggerElement.value = currentElement.value;
		});
		function onClick(event) {
			if (!rootContext.open.value) recordTriggerPress(rootContext, event.currentTarget);
			rootContext.onOpenToggle();
		}
		return (_ctx, _cache) => {
			return openBlock(), createBlock(unref(Primitive), mergeProps(props, {
				ref: unref(forwardRef),
				type: __props.as === "button" ? "button" : void 0,
				"aria-haspopup": "dialog",
				"aria-expanded": unref(rootContext).open.value || false,
				"aria-controls": unref(rootContext).open.value ? unref(contentId) : void 0,
				"data-state": unref(rootContext).open.value ? "open" : "closed",
				onClick
			}), {
				default: withCtx(() => [renderSlot(_ctx.$slots, "default")]),
				_: 3
			}, 16, [
				"type",
				"aria-expanded",
				"aria-controls",
				"data-state"
			]);
		};
	}
});
// src/components/ui/dialog/Dialog.vue?vue&type=script&setup=true&lang.ts
var Dialog_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "Dialog",
	__ssrInlineRender: true,
	props: {
		open: { type: Boolean },
		defaultOpen: { type: Boolean },
		modal: { type: Boolean },
		unmountOnHide: { type: Boolean }
	},
	emits: ["update:open"],
	setup(__props, { emit: __emit }) {
		const forwarded = useForwardPropsEmits(__props, __emit);
		return (_ctx, _push, _parent, _attrs) => {
			_push(ssrRenderComponent(unref(DialogRoot_default), mergeProps({ "data-slot": "dialog" }, unref(forwarded), _attrs), {
				default: withCtx((slotProps, _push, _parent, _scopeId) => {
					if (_push) ssrRenderSlot(_ctx.$slots, "default", slotProps, null, _push, _parent, _scopeId);
					else return [renderSlot(_ctx.$slots, "default", slotProps)];
				}),
				_: 3
			}, _parent));
		};
	}
});
// src/components/ui/dialog/Dialog.vue
var _sfc_setup$9 = Dialog_vue_vue_type_script_setup_true_lang_default.setup;
Dialog_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/ui/dialog/Dialog.vue");
	return _sfc_setup$9 ? _sfc_setup$9(props, ctx) : void 0;
};
var Dialog_default = Dialog_vue_vue_type_script_setup_true_lang_default;
// src/components/ui/dialog/DialogClose.vue?vue&type=script&setup=true&lang.ts
var DialogClose_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "DialogClose",
	__ssrInlineRender: true,
	props: {
		asChild: { type: Boolean },
		as: { type: [
			String,
			Object,
			Function
		] }
	},
	setup(__props) {
		const props = __props;
		return (_ctx, _push, _parent, _attrs) => {
			_push(ssrRenderComponent(unref(DialogClose_default$1), mergeProps({ "data-slot": "dialog-close" }, props, _attrs), {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) ssrRenderSlot(_ctx.$slots, "default", {}, null, _push, _parent, _scopeId);
					else return [renderSlot(_ctx.$slots, "default")];
				}),
				_: 3
			}, _parent));
		};
	}
});
// src/components/ui/dialog/DialogClose.vue
var _sfc_setup$8 = DialogClose_vue_vue_type_script_setup_true_lang_default.setup;
DialogClose_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/ui/dialog/DialogClose.vue");
	return _sfc_setup$8 ? _sfc_setup$8(props, ctx) : void 0;
};
var DialogClose_default = DialogClose_vue_vue_type_script_setup_true_lang_default;
// src/components/ui/dialog/DialogOverlay.vue?vue&type=script&setup=true&lang.ts
var DialogOverlay_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "DialogOverlay",
	__ssrInlineRender: true,
	props: {
		forceMount: { type: Boolean },
		asChild: { type: Boolean },
		as: { type: [
			String,
			Object,
			Function
		] },
		class: { type: [
			Boolean,
			null,
			String,
			Object,
			Array
		] }
	},
	setup(__props) {
		const props = __props;
		const delegatedProps = reactiveOmit(props, "class");
		return (_ctx, _push, _parent, _attrs) => {
			_push(ssrRenderComponent(unref(DialogOverlay_default$1), mergeProps({ "data-slot": "dialog-overlay" }, unref(delegatedProps), { class: unref(cn)("data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/80", props.class) }, _attrs), {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) ssrRenderSlot(_ctx.$slots, "default", {}, null, _push, _parent, _scopeId);
					else return [renderSlot(_ctx.$slots, "default")];
				}),
				_: 3
			}, _parent));
		};
	}
});
// src/components/ui/dialog/DialogOverlay.vue
var _sfc_setup$7 = DialogOverlay_vue_vue_type_script_setup_true_lang_default.setup;
DialogOverlay_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/ui/dialog/DialogOverlay.vue");
	return _sfc_setup$7 ? _sfc_setup$7(props, ctx) : void 0;
};
var DialogOverlay_default = DialogOverlay_vue_vue_type_script_setup_true_lang_default;
// src/components/ui/dialog/DialogContent.vue?vue&type=script&setup=true&lang.ts
var DialogContent_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	inheritAttrs: false,
	__name: "DialogContent",
	__ssrInlineRender: true,
	props: {
		forceMount: { type: Boolean },
		disableOutsidePointerEvents: { type: Boolean },
		asChild: { type: Boolean },
		as: {},
		class: { type: [
			Boolean,
			null,
			String,
			Object,
			Array
		] },
		showCloseButton: {
			type: Boolean,
			default: true
		}
	},
	emits: [
		"escapeKeyDown",
		"pointerDownOutside",
		"focusOutside",
		"interactOutside",
		"openAutoFocus",
		"closeAutoFocus"
	],
	setup(__props, { emit: __emit }) {
		const props = __props;
		const emits = __emit;
		const forwarded = useForwardPropsEmits(reactiveOmit(props, "class"), emits);
		return (_ctx, _push, _parent, _attrs) => {
			_push(ssrRenderComponent(unref(DialogPortal_default), _attrs, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(ssrRenderComponent(DialogOverlay_default, null, null, _parent, _scopeId));
						_push(ssrRenderComponent(unref(DialogContent_default$1), mergeProps({ "data-slot": "dialog-content" }, {
							..._ctx.$attrs,
							...unref(forwarded)
						}, { class: unref(cn)("bg-background data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-lg border p-6 shadow-lg duration-200 sm:max-w-lg", props.class) }), {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									ssrRenderSlot(_ctx.$slots, "default", {}, null, _push, _parent, _scopeId);
									if (__props.showCloseButton) _push(ssrRenderComponent(unref(DialogClose_default$1), {
										"data-slot": "dialog-close",
										class: "ring-offset-background focus:ring-ring data-[state=open]:bg-accent data-[state=open]:text-muted-foreground absolute top-4 right-4 rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
									}, {
										default: withCtx((_, _push, _parent, _scopeId) => {
											if (_push) {
												_push(ssrRenderComponent(unref(render), null, null, _parent, _scopeId));
												_push(`<span class="sr-only"${_scopeId}>${ssrInterpolate(_ctx.$t("common.close"))}</span>`);
											} else return [createVNode(unref(render)), createVNode("span", { class: "sr-only" }, toDisplayString(_ctx.$t("common.close")), 1)];
										}),
										_: 1
									}, _parent, _scopeId));
									else _push(`<!---->`);
								} else return [renderSlot(_ctx.$slots, "default"), __props.showCloseButton ? (openBlock(), createBlock(unref(DialogClose_default$1), {
									key: 0,
									"data-slot": "dialog-close",
									class: "ring-offset-background focus:ring-ring data-[state=open]:bg-accent data-[state=open]:text-muted-foreground absolute top-4 right-4 rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
								}, {
									default: withCtx(() => [createVNode(unref(render)), createVNode("span", { class: "sr-only" }, toDisplayString(_ctx.$t("common.close")), 1)]),
									_: 1
								})) : createCommentVNode("", true)];
							}),
							_: 3
						}, _parent, _scopeId));
					} else return [createVNode(DialogOverlay_default), createVNode(unref(DialogContent_default$1), mergeProps({ "data-slot": "dialog-content" }, {
						..._ctx.$attrs,
						...unref(forwarded)
					}, { class: unref(cn)("bg-background data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-lg border p-6 shadow-lg duration-200 sm:max-w-lg", props.class) }), {
						default: withCtx(() => [renderSlot(_ctx.$slots, "default"), __props.showCloseButton ? (openBlock(), createBlock(unref(DialogClose_default$1), {
							key: 0,
							"data-slot": "dialog-close",
							class: "ring-offset-background focus:ring-ring data-[state=open]:bg-accent data-[state=open]:text-muted-foreground absolute top-4 right-4 rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
						}, {
							default: withCtx(() => [createVNode(unref(render)), createVNode("span", { class: "sr-only" }, toDisplayString(_ctx.$t("common.close")), 1)]),
							_: 1
						})) : createCommentVNode("", true)]),
						_: 3
					}, 16, ["class"])];
				}),
				_: 3
			}, _parent));
		};
	}
});
// src/components/ui/dialog/DialogContent.vue
var _sfc_setup$6 = DialogContent_vue_vue_type_script_setup_true_lang_default.setup;
DialogContent_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/ui/dialog/DialogContent.vue");
	return _sfc_setup$6 ? _sfc_setup$6(props, ctx) : void 0;
};
var DialogContent_default = DialogContent_vue_vue_type_script_setup_true_lang_default;
// src/components/ui/dialog/DialogDescription.vue?vue&type=script&setup=true&lang.ts
var DialogDescription_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "DialogDescription",
	__ssrInlineRender: true,
	props: {
		asChild: { type: Boolean },
		as: { type: [
			String,
			Object,
			Function
		] },
		class: { type: [
			Boolean,
			null,
			String,
			Object,
			Array
		] }
	},
	setup(__props) {
		const props = __props;
		const forwardedProps = useForwardProps(reactiveOmit(props, "class"));
		return (_ctx, _push, _parent, _attrs) => {
			_push(ssrRenderComponent(unref(DialogDescription_default$1), mergeProps({ "data-slot": "dialog-description" }, unref(forwardedProps), { class: unref(cn)("text-muted-foreground text-sm", props.class) }, _attrs), {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) ssrRenderSlot(_ctx.$slots, "default", {}, null, _push, _parent, _scopeId);
					else return [renderSlot(_ctx.$slots, "default")];
				}),
				_: 3
			}, _parent));
		};
	}
});
// src/components/ui/dialog/DialogDescription.vue
var _sfc_setup$5 = DialogDescription_vue_vue_type_script_setup_true_lang_default.setup;
DialogDescription_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/ui/dialog/DialogDescription.vue");
	return _sfc_setup$5 ? _sfc_setup$5(props, ctx) : void 0;
};
var DialogDescription_default = DialogDescription_vue_vue_type_script_setup_true_lang_default;
// src/components/ui/dialog/DialogFooter.vue?vue&type=script&setup=true&lang.ts
var DialogFooter_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "DialogFooter",
	__ssrInlineRender: true,
	props: {
		class: { type: [
			Boolean,
			null,
			String,
			Object,
			Array
		] },
		showCloseButton: {
			type: Boolean,
			default: false
		}
	},
	setup(__props) {
		const props = __props;
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<div${ssrRenderAttrs(mergeProps({
				"data-slot": "dialog-footer",
				class: unref(cn)("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", props.class)
			}, _attrs))}>`);
			ssrRenderSlot(_ctx.$slots, "default", {}, null, _push, _parent);
			if (__props.showCloseButton) _push(ssrRenderComponent(unref(DialogClose_default$1), { "as-child": "" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(ssrRenderComponent(unref(Button_default), { variant: "outline" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(` Close `);
							else return [createTextVNode(" Close ")];
						}),
						_: 1
					}, _parent, _scopeId));
					else return [createVNode(unref(Button_default), { variant: "outline" }, {
						default: withCtx(() => [createTextVNode(" Close ")]),
						_: 1
					})];
				}),
				_: 1
			}, _parent));
			else _push(`<!---->`);
			_push(`</div>`);
		};
	}
});
// src/components/ui/dialog/DialogFooter.vue
var _sfc_setup$4 = DialogFooter_vue_vue_type_script_setup_true_lang_default.setup;
DialogFooter_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/ui/dialog/DialogFooter.vue");
	return _sfc_setup$4 ? _sfc_setup$4(props, ctx) : void 0;
};
// src/components/ui/dialog/DialogHeader.vue?vue&type=script&setup=true&lang.ts
var DialogHeader_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "DialogHeader",
	__ssrInlineRender: true,
	props: { class: { type: [
		Boolean,
		null,
		String,
		Object,
		Array
	] } },
	setup(__props) {
		const props = __props;
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<div${ssrRenderAttrs(mergeProps({
				"data-slot": "dialog-header",
				class: unref(cn)("flex flex-col gap-2 text-center sm:text-left", props.class)
			}, _attrs))}>`);
			ssrRenderSlot(_ctx.$slots, "default", {}, null, _push, _parent);
			_push(`</div>`);
		};
	}
});
// src/components/ui/dialog/DialogHeader.vue
var _sfc_setup$3 = DialogHeader_vue_vue_type_script_setup_true_lang_default.setup;
DialogHeader_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/ui/dialog/DialogHeader.vue");
	return _sfc_setup$3 ? _sfc_setup$3(props, ctx) : void 0;
};
var DialogHeader_default = DialogHeader_vue_vue_type_script_setup_true_lang_default;
// src/components/ui/dialog/DialogScrollContent.vue?vue&type=script&setup=true&lang.ts
var DialogScrollContent_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	inheritAttrs: false,
	__name: "DialogScrollContent",
	__ssrInlineRender: true,
	props: {
		forceMount: { type: Boolean },
		disableOutsidePointerEvents: { type: Boolean },
		asChild: { type: Boolean },
		as: { type: [
			String,
			Object,
			Function
		] },
		class: { type: [
			Boolean,
			null,
			String,
			Object,
			Array
		] }
	},
	emits: [
		"escapeKeyDown",
		"pointerDownOutside",
		"focusOutside",
		"interactOutside",
		"openAutoFocus",
		"closeAutoFocus"
	],
	setup(__props, { emit: __emit }) {
		const props = __props;
		const emits = __emit;
		const forwarded = useForwardPropsEmits(reactiveOmit(props, "class"), emits);
		return (_ctx, _push, _parent, _attrs) => {
			_push(ssrRenderComponent(unref(DialogPortal_default), _attrs, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(ssrRenderComponent(unref(DialogOverlay_default$1), { class: "fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(ssrRenderComponent(unref(DialogContent_default$1), mergeProps({ class: unref(cn)("relative z-50 grid w-full max-w-lg my-8 gap-4 border border-border bg-background p-6 shadow-lg duration-200 sm:rounded-lg md:w-full", props.class) }, {
								..._ctx.$attrs,
								...unref(forwarded)
							}, { onPointerDownOutside: (event) => {
								const originalEvent = event.detail.originalEvent;
								const target = originalEvent.target;
								if (originalEvent.offsetX > target.clientWidth || originalEvent.offsetY > target.clientHeight) event.preventDefault();
							} }), {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) {
										ssrRenderSlot(_ctx.$slots, "default", {}, null, _push, _parent, _scopeId);
										_push(ssrRenderComponent(unref(DialogClose_default$1), { class: "absolute top-4 right-4 p-0.5 transition-colors rounded-md hover:bg-secondary" }, {
											default: withCtx((_, _push, _parent, _scopeId) => {
												if (_push) {
													_push(ssrRenderComponent(unref(render), { class: "w-4 h-4" }, null, _parent, _scopeId));
													_push(`<span class="sr-only"${_scopeId}>Close</span>`);
												} else return [createVNode(unref(render), { class: "w-4 h-4" }), createVNode("span", { class: "sr-only" }, "Close")];
											}),
											_: 1
										}, _parent, _scopeId));
									} else return [renderSlot(_ctx.$slots, "default"), createVNode(unref(DialogClose_default$1), { class: "absolute top-4 right-4 p-0.5 transition-colors rounded-md hover:bg-secondary" }, {
										default: withCtx(() => [createVNode(unref(render), { class: "w-4 h-4" }), createVNode("span", { class: "sr-only" }, "Close")]),
										_: 1
									})];
								}),
								_: 3
							}, _parent, _scopeId));
							else return [createVNode(unref(DialogContent_default$1), mergeProps({ class: unref(cn)("relative z-50 grid w-full max-w-lg my-8 gap-4 border border-border bg-background p-6 shadow-lg duration-200 sm:rounded-lg md:w-full", props.class) }, {
								..._ctx.$attrs,
								...unref(forwarded)
							}, { onPointerDownOutside: (event) => {
								const originalEvent = event.detail.originalEvent;
								const target = originalEvent.target;
								if (originalEvent.offsetX > target.clientWidth || originalEvent.offsetY > target.clientHeight) event.preventDefault();
							} }), {
								default: withCtx(() => [renderSlot(_ctx.$slots, "default"), createVNode(unref(DialogClose_default$1), { class: "absolute top-4 right-4 p-0.5 transition-colors rounded-md hover:bg-secondary" }, {
									default: withCtx(() => [createVNode(unref(render), { class: "w-4 h-4" }), createVNode("span", { class: "sr-only" }, "Close")]),
									_: 1
								})]),
								_: 3
							}, 16, ["class", "onPointerDownOutside"])];
						}),
						_: 3
					}, _parent, _scopeId));
					else return [createVNode(unref(DialogOverlay_default$1), { class: "fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" }, {
						default: withCtx(() => [createVNode(unref(DialogContent_default$1), mergeProps({ class: unref(cn)("relative z-50 grid w-full max-w-lg my-8 gap-4 border border-border bg-background p-6 shadow-lg duration-200 sm:rounded-lg md:w-full", props.class) }, {
							..._ctx.$attrs,
							...unref(forwarded)
						}, { onPointerDownOutside: (event) => {
							const originalEvent = event.detail.originalEvent;
							const target = originalEvent.target;
							if (originalEvent.offsetX > target.clientWidth || originalEvent.offsetY > target.clientHeight) event.preventDefault();
						} }), {
							default: withCtx(() => [renderSlot(_ctx.$slots, "default"), createVNode(unref(DialogClose_default$1), { class: "absolute top-4 right-4 p-0.5 transition-colors rounded-md hover:bg-secondary" }, {
								default: withCtx(() => [createVNode(unref(render), { class: "w-4 h-4" }), createVNode("span", { class: "sr-only" }, "Close")]),
								_: 1
							})]),
							_: 3
						}, 16, ["class", "onPointerDownOutside"])]),
						_: 3
					})];
				}),
				_: 3
			}, _parent));
		};
	}
});
// src/components/ui/dialog/DialogScrollContent.vue
var _sfc_setup$2 = DialogScrollContent_vue_vue_type_script_setup_true_lang_default.setup;
DialogScrollContent_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/ui/dialog/DialogScrollContent.vue");
	return _sfc_setup$2 ? _sfc_setup$2(props, ctx) : void 0;
};
// src/components/ui/dialog/DialogTitle.vue?vue&type=script&setup=true&lang.ts
var DialogTitle_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "DialogTitle",
	__ssrInlineRender: true,
	props: {
		asChild: { type: Boolean },
		as: { type: [
			String,
			Object,
			Function
		] },
		class: { type: [
			Boolean,
			null,
			String,
			Object,
			Array
		] }
	},
	setup(__props) {
		const props = __props;
		const forwardedProps = useForwardProps(reactiveOmit(props, "class"));
		return (_ctx, _push, _parent, _attrs) => {
			_push(ssrRenderComponent(unref(DialogTitle_default$1), mergeProps({ "data-slot": "dialog-title" }, unref(forwardedProps), { class: unref(cn)("text-lg leading-none font-semibold", props.class) }, _attrs), {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) ssrRenderSlot(_ctx.$slots, "default", {}, null, _push, _parent, _scopeId);
					else return [renderSlot(_ctx.$slots, "default")];
				}),
				_: 3
			}, _parent));
		};
	}
});
// src/components/ui/dialog/DialogTitle.vue
var _sfc_setup$1 = DialogTitle_vue_vue_type_script_setup_true_lang_default.setup;
DialogTitle_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/ui/dialog/DialogTitle.vue");
	return _sfc_setup$1 ? _sfc_setup$1(props, ctx) : void 0;
};
var DialogTitle_default = DialogTitle_vue_vue_type_script_setup_true_lang_default;
// src/components/ui/dialog/DialogTrigger.vue?vue&type=script&setup=true&lang.ts
var DialogTrigger_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "DialogTrigger",
	__ssrInlineRender: true,
	props: {
		asChild: { type: Boolean },
		as: { type: [
			String,
			Object,
			Function
		] }
	},
	setup(__props) {
		const props = __props;
		return (_ctx, _push, _parent, _attrs) => {
			_push(ssrRenderComponent(unref(DialogTrigger_default$1), mergeProps({ "data-slot": "dialog-trigger" }, props, _attrs), {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) ssrRenderSlot(_ctx.$slots, "default", {}, null, _push, _parent, _scopeId);
					else return [renderSlot(_ctx.$slots, "default")];
				}),
				_: 3
			}, _parent));
		};
	}
});
// src/components/ui/dialog/DialogTrigger.vue
var _sfc_setup = DialogTrigger_vue_vue_type_script_setup_true_lang_default.setup;
DialogTrigger_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/ui/dialog/DialogTrigger.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var DialogTrigger_default = DialogTrigger_vue_vue_type_script_setup_true_lang_default;
export { DialogContent_default as a, DialogDescription_default as i, DialogTitle_default as n, DialogClose_default as o, DialogHeader_default as r, Dialog_default as s, DialogTrigger_default as t };
