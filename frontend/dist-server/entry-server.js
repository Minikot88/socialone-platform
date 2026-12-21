import { renderToString } from "@vue/server-renderer";
import { Comment, Fragment, Text, cloneVNode, computed, createApp, createBlock, createCommentVNode, createElementBlock, createElementVNode, createSSRApp, createTextVNode, createVNode, defineAsyncComponent, defineComponent, effectScope, getCurrentInstance as getCurrentInstance$1, getCurrentScope, h, inject, isRef, isVNode as isVNode$1, mergeModels, mergeProps, nextTick, normalizeClass, normalizeProps, normalizeStyle, onBeforeUnmount, onMounted, onScopeDispose, onUnmounted, openBlock, ref, renderList, renderSlot, resolveComponent, resolveDynamicComponent, shallowRef, toDisplayString as toDisplayString$1, toRaw, unref, useAttrs, useId, useModel, useSSRContext, watch, watchEffect, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrRenderAttr, ssrRenderAttrs, ssrRenderClass, ssrRenderComponent, ssrRenderDynamicAttr, ssrRenderDynamicModel, ssrRenderList, ssrRenderSlot, ssrRenderStyle, ssrRenderVNode } from "vue/server-renderer";
import { RouterLink, RouterView, createMemoryHistory, createRouter, createWebHistory, useRoute, useRouter } from "vue-router";
import { createPinia, defineStore } from "pinia";
import { ArrowRight, AtSign, Bell, Camera, ChevronDown, CircleAlert, CircleHelp, Eye, EyeOff, Gamepad2, Globe, Headphones, Headset, House, LayoutDashboard, LoaderCircle, LockKeyhole, LogIn, Mail, Moon, Music2, PackageOpen, Radio, Search, ShieldCheck, ShoppingBag, ShoppingCart, Sparkles, Sun, Tag, UserRound, UsersRound, Video, Wallet, Wifi, WifiOff, X, Zap } from "lucide-vue-next";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { cva } from "class-variance-authority";
// node_modules/.pnpm/@intlify+shared@11.4.27/node_modules/@intlify/shared/dist/shared.mjs
/*!
* shared v11.4.27
* (c) 2026 kazuya kawaguchi
* Released under the MIT License.
*/
/**
* Original Utilities
* written by kazuya kawaguchi
*/
var inBrowser = typeof window !== "undefined";
var mark;
var measure;
if (process.env.NODE_ENV !== "production") {
	const perf = inBrowser && window.performance;
	if (perf && perf.mark && perf.measure && perf.clearMarks && perf.clearMeasures) {
		mark = (tag) => {
			perf.mark(tag);
		};
		measure = (name, startTag, endTag) => {
			perf.measure(name, startTag, endTag);
			perf.clearMarks(startTag);
			perf.clearMarks(endTag);
		};
	}
}
var RE_ARGS = /\{([0-9a-zA-Z]+)\}/g;
function format$1(message, ...args) {
	if (args.length === 1 && isObject(args[0])) args = args[0];
	if (!args || !args.hasOwnProperty) args = {};
	return message.replace(RE_ARGS, (match, identifier) => {
		return args.hasOwnProperty(identifier) ? args[identifier] : "";
	});
}
var makeSymbol = (name, shareable = false) => !shareable ? Symbol(name) : Symbol.for(name);
var generateFormatCacheKey = (locale, key, source) => friendlyJSONstringify({
	l: locale,
	k: key,
	s: source
});
var friendlyJSONstringify = (json) => JSON.stringify(json).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029").replace(/\u0027/g, "\\u0027");
var isNumber = (val) => typeof val === "number" && isFinite(val);
function toDevtoolsGroupId(type, key) {
	return isString(key) || isNumber(key) ? `${type}:${key}` : type;
}
var isDate = (val) => toTypeString(val) === "[object Date]";
var isRegExp = (val) => toTypeString(val) === "[object RegExp]";
var isEmptyObject = (val) => isPlainObject(val) && Object.keys(val).length === 0;
var assign = Object.assign;
var _create = Object.create;
var create$2 = (obj = null) => _create(obj);
var _globalThis;
var getGlobalThis = () => {
	return _globalThis || (_globalThis = typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : create$2());
};
var hasOwnProperty = Object.prototype.hasOwnProperty;
function hasOwn(obj, key) {
	return hasOwnProperty.call(obj, key);
}
/**
* Get `obj[key]` only when `key` is an own property of `obj`, so that a key
* such as `constructor` does not read a property inherited from
* `Object.prototype`.
* The property is read before the check, so that a reactive `obj` tracks
* `key` even when it is missing.
*/
function getOwn(obj, key) {
	const value = obj[key];
	return hasOwn(obj, key) ? value : void 0;
}
/**
* Whether `key` is a property name of `Object.prototype`, such as `__proto__`,
* `constructor` or `toString`.
* On a plain object, such a key reads a built-in, and assigning to `__proto__`
* replaces the prototype.
*/
function isObjectPrototypeKey(key) {
	return hasOwn(Object.prototype, key);
}
/**
* Useful Utilities By Evan you
* Modified by kazuya kawaguchi
* MIT License
* https://github.com/vuejs/vue-next/blob/master/packages/shared/src/index.ts
* https://github.com/vuejs/vue-next/blob/master/packages/shared/src/codeframe.ts
*/
var isArray = Array.isArray;
var isFunction = (val) => typeof val === "function";
var isString = (val) => typeof val === "string";
var isBoolean = (val) => typeof val === "boolean";
var isObject = (val) => val !== null && typeof val === "object";
var isPromise = (val) => {
	return isObject(val) && isFunction(val.then) && isFunction(val.catch);
};
var objectToString = Object.prototype.toString;
var toTypeString = (value) => objectToString.call(value);
var isPlainObject = (val) => toTypeString(val) === "[object Object]";
var toDisplayString = (val) => {
	return val == null ? "" : isArray(val) || isPlainObject(val) && val.toString === objectToString ? JSON.stringify(val, null, 2) : String(val);
};
function join(items, separator = "") {
	return items.reduce((str, item, index) => index === 0 ? str + item : str + separator + item, "");
}
var RANGE = 2;
function generateCodeFrame(source, start = 0, end = source.length) {
	const lines = source.split(/\r?\n/);
	let count = 0;
	const res = [];
	for (let i = 0; i < lines.length; i++) {
		count += lines[i].length + 1;
		if (count >= start) {
			for (let j = i - RANGE; j <= i + RANGE || end > count; j++) {
				if (j < 0 || j >= lines.length) continue;
				const line = j + 1;
				res.push(`${line}${" ".repeat(3 - String(line).length)}|  ${lines[j]}`);
				const lineLength = lines[j].length;
				if (j === i) {
					const pad = start - (count - lineLength) + 1;
					const length = Math.max(1, end > count ? lineLength - pad : end - start);
					res.push(`   |  ` + " ".repeat(pad) + "^".repeat(length));
				} else if (j > i) {
					if (end > count) {
						const length = Math.max(Math.min(end - count, lineLength), 1);
						res.push(`   |  ` + "^".repeat(length));
					}
					count += lineLength + 1;
				}
			}
			break;
		}
	}
	return res.join("\n");
}
function warn(msg, err) {
	if (typeof console !== "undefined") {
		console.warn(`[intlify] ` + msg);
		/* istanbul ignore if */
		if (err) console.warn(err.stack);
	}
}
var hasWarned = {};
function warnOnce(msg) {
	if (!hasWarned[msg]) {
		hasWarned[msg] = true;
		warn(msg);
	}
}
function escapeHtml(rawText) {
	return rawText.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;").replace(/\//g, "&#x2F;").replace(/=/g, "&#x3D;");
}
function escapeAttributeValue(value) {
	return value.replace(/&(?![a-z0-9#]{2,6};)/gi, "&amp;").replace(/"/g, "&quot;").replace(/'/g, "&apos;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
var javascriptSchemePattern = /^javascript:/i;
var dataSchemePattern = /^data:/i;
var urlAttributePattern = /^(?:href|xlink:href|src|data|action|formaction)$/i;
var useElementPattern = /^use$/i;
var hrefAttributePattern = /^(?:href|xlink:href)$/i;
var numericCharacterReferencePattern = /&#(?:x([0-9a-f]+)|(\d+));?/gi;
var namedWhitespaceCharacterReferencePattern = /&(?:Tab|NewLine);/g;
var colonCharacterReferencePattern = /&colon;?/gi;
var controlOrWhitespacePattern = /[\u0000-\u0020\u007f-\u009f]/g;
var eventHandlerPattern = /^on\w/i;
var srcdocPattern = /^srcdoc$/i;
var dangerousElementPattern = /^(?:base|animate|set|script|plaintext)$/i;
var textContentElementPattern = /^(?:iframe|noembed|noframes|noscript|style|textarea|title|xmp)$/i;
var tagStartPattern = /<(\/?)([a-z][^\t\n\f\r />]*)/iy;
var tagStepPattern = /([\t\n\f\r /]*)(?:(>)|([^\t\n\f\r />][^\t\n\f\r />=]*)(?:[\t\n\f\r ]*=[\t\n\f\r ]*(?:(["'])([\s\S]*?)(\4|$)|([^\t\n\f\r >]*)))?)/y;
var commentPattern = /<!--(?:>|->|[\s\S]*?--!?>)/y;
function decodeNumericCharacterReference(match, hex, decimal) {
	const digits = hex || decimal;
	if (!digits) return match;
	const codePoint = Number.parseInt(digits, hex ? 16 : 10);
	return codePoint <= 127 ? String.fromCharCode(codePoint) : match;
}
function normalizeUrl(value) {
	return value.replace(numericCharacterReferencePattern, decodeNumericCharacterReference).replace(namedWhitespaceCharacterReferencePattern, "").replace(colonCharacterReferencePattern, ":").replace(controlOrWhitespacePattern, "");
}
function hasJavascriptScheme(value) {
	return javascriptSchemePattern.test(normalizeUrl(value));
}
function sanitizeStyleValue(value) {
	const urlPattern = /url\s*\(/gi;
	let sanitized = "";
	let cursor = 0;
	let match;
	while ((match = urlPattern.exec(value)) !== null) {
		const urlStart = match.index;
		const openParenIndex = urlPattern.lastIndex - 1;
		let index = openParenIndex + 1;
		let depth = 1;
		let quote = null;
		for (; index < value.length; index++) {
			const char = value[index];
			if (quote) {
				if (char === quote) quote = null;
				continue;
			}
			if (char === "\"" || char === "'") quote = char;
			else if (char === "(") depth++;
			else if (char === ")") {
				depth--;
				if (depth === 0) break;
			}
		}
		if (depth !== 0) break;
		const rawUrlValue = value.slice(openParenIndex + 1, index).trim();
		const unquotedUrlValue = rawUrlValue.startsWith("\"") && rawUrlValue.endsWith("\"") || rawUrlValue.startsWith("'") && rawUrlValue.endsWith("'") ? rawUrlValue.slice(1, -1).trim() : rawUrlValue;
		sanitized += value.slice(cursor, urlStart);
		sanitized += hasJavascriptScheme(unquotedUrlValue) ? "url(about:blank)" : value.slice(urlStart, index + 1);
		cursor = index + 1;
	}
	return sanitized + value.slice(cursor);
}
function sanitizeAttributeValue(attrName, value, tagName = "") {
	if (urlAttributePattern.test(attrName)) {
		const url = normalizeUrl(value);
		if (javascriptSchemePattern.test(url) || dataSchemePattern.test(url) && hrefAttributePattern.test(attrName) && useElementPattern.test(tagName)) return "about:blank";
	}
	return escapeAttributeValue(attrName.toLowerCase() === "style" ? sanitizeStyleValue(value) : value);
}
function escapeLessThan(text) {
	return text.replace(/</g, "&lt;");
}
function serializeAttribute(tagName, attrName, value, quote, neutralized) {
	let name = attrName;
	if (eventHandlerPattern.test(attrName)) {
		neutralized.eventHandler = true;
		name = `&#111;n${attrName.slice(2)}`;
	} else if (srcdocPattern.test(attrName)) {
		neutralized.srcdoc = true;
		name = `&#115;${attrName.slice(1)}`;
	}
	if (value === void 0) return name;
	const valueQuote = quote || "";
	return `${name}=${valueQuote}${sanitizeAttributeValue(attrName, value, tagName)}${valueQuote}`;
}
var HTML = 0;
var SVG = 1;
var MATHML = 2;
var notOpenedElementPattern = /^(?:area|base|basefont|bgsound|br|col|embed|frame|hr|image|img|input|keygen|link|meta|param|source|track|wbr|html|head|body|frameset)$/;
var breakoutElementPattern = /^(?:b|big|blockquote|body|br|center|code|dd|div|dl|dt|em|embed|h[1-6]|head|hr|i|img|li|listing|menu|meta|nobr|ol|p|pre|ruby|s|small|span|strong|strike|sub|sup|table|tt|u|ul|var)$/;
var paragraphClosingElementPattern = /^(?:address|article|aside|blockquote|center|details|dialog|dir|div|dl|fieldset|figcaption|figure|footer|header|hgroup|main|menu|nav|ol|p|search|section|summary|ul|h[1-6]|pre|listing|form|li|dd|dt|plaintext|table|hr|xmp)$/;
var buttonScopeElementPattern = /^(?:applet|caption|html|table|td|th|marquee|object|template|button)$/;
var svgIntegrationPattern = /^(?:foreignobject|desc|title)$/;
var integrationNamePattern = /^(?:foreignobject|desc|mi|mo|mn|ms|mtext|annotation-xml)$/;
var mathmlIntegrationPattern = /^(?:mi|mo|mn|ms|mtext)$/;
var htmlEncodingPattern = /^(?:text\/html|application\/xhtml\+xml)$/i;
function asciiLowercase(text) {
	return text.replace(/[A-Z]+/g, (upper) => upper.toLowerCase());
}
function isForeignContext(top, name) {
	return !!top && top.namespace !== HTML && (!top.integration || mathmlIntegrationPattern.test(top.name) && (name === "mglyph" || name === "malignmark")) && !(top.name === "annotation-xml" && name === "svg");
}
function isBreakout(name, attributes) {
	return breakoutElementPattern.test(name) || name === "font" && (attributes.has("color") || attributes.has("face") || attributes.has("size"));
}
function closeDownTo(stack, length, parts) {
	let endTags = "";
	for (let index = stack.length - 1; index >= length; index--) {
		const element = stack[index];
		if (element.namespace === HTML && element.name === "form") parts[element.part] = escapeLessThan(parts[element.part]);
		else endTags += `</${element.name}>`;
	}
	stack.length = length;
	return endTags;
}
function closeForeign(stack, parts) {
	let length = stack.length;
	while (length > 0 && stack[length - 1].namespace !== HTML && !stack[length - 1].integration) length--;
	return closeDownTo(stack, length, parts);
}
/**
* Open an element for a start tag, as the tree builder does
*
* @returns The end tags to write before the start tag: the SVG and MathML elements that it ends, and a `<p>`
* of the translation that it closes, with the elements in the `<p>` (so that no formatting element in it is
* made again after it), or `undefined` when the start tag becomes text
*/
function openElement(stack, parts, name, attributes, selfClosing, neutralized) {
	const part = parts.length + 1;
	let endTags = "";
	const top = stack[stack.length - 1];
	if (isForeignContext(top, name)) {
		if (!isBreakout(name, attributes)) {
			const encoding = top.namespace === MATHML && name === "annotation-xml" ? sanitizeAttributeValue("encoding", attributes.get("encoding") || "").replace(numericCharacterReferencePattern, decodeNumericCharacterReference) : "";
			if (encoding.includes("&")) {
				neutralized.encoding = true;
				return;
			}
			if (!selfClosing) stack.push({
				name,
				namespace: top.namespace,
				integration: top.namespace === SVG ? svgIntegrationPattern.test(name) : mathmlIntegrationPattern.test(name) || htmlEncodingPattern.test(encoding),
				part
			});
			return endTags;
		}
		endTags = closeForeign(stack, parts);
	}
	if (paragraphClosingElementPattern.test(name)) for (let index = stack.length - 1; index >= 0; index--) {
		const element = stack[index];
		if (element.namespace === HTML ? buttonScopeElementPattern.test(element.name) : element.integration) break;
		if (element.namespace === HTML && element.name === "p") {
			endTags += closeDownTo(stack, index, parts);
			break;
		}
	}
	if (integrationNamePattern.test(name)) return;
	if (name === "svg" || name === "math") {
		if (!selfClosing) stack.push({
			name,
			namespace: name === "svg" ? SVG : MATHML,
			integration: false,
			part
		});
	} else if (!notOpenedElementPattern.test(name)) stack.push({
		name,
		namespace: HTML,
		integration: false,
		part
	});
	return endTags;
}
/**
* Close the element of an end tag: an SVG or MathML element with the same name above the innermost HTML
* element, or else an HTML element with the same name
*
* @returns The end tags to write before the end tag (of the elements in the closed element), or `undefined`
* when the end tag closes nothing in the translation, and is removed
*/
function closeElement(stack, parts, name) {
	let endTags = "";
	if (name === "p" || name === "br") endTags = closeForeign(stack, parts);
	let index = stack.length - 1;
	while (index >= 0 && stack[index].namespace !== HTML && stack[index].name !== name) index--;
	if (index >= 0 && stack[index].namespace !== HTML);
	else while (index >= 0 && !(stack[index].namespace === HTML && stack[index].name === name)) index--;
	if (index < 0) return name === "br" || name === "p" ? endTags : void 0;
	endTags += closeDownTo(stack, index + 1, parts);
	stack.length = index;
	return endTags;
}
/**
* Read a tag with the rules of the HTML tokenizer.
* A start tag is written again with its attributes sanitized, and an end tag is kept as it is
*
* @param html - The HTML
* @param start - The index of `<`
* @param neutralized - What has been neutralized
* @returns The tag, the tag name, the index after the tag (-1 when the tag is not closed),
* whether the start tag is self-closing (`/>`), and the attributes of the start tag,
* or `undefined` when `<` does not start a tag
*/
function readTag(html, start, neutralized) {
	tagStartPattern.lastIndex = start;
	const tagStart = tagStartPattern.exec(html);
	if (!tagStart) return;
	const [, slash, tagName] = tagStart;
	let tag = tagStart[0];
	const attributes = /* @__PURE__ */ new Map();
	let step;
	tagStepPattern.lastIndex = tagStartPattern.lastIndex;
	while (step = tagStepPattern.exec(html)) {
		const [raw, separator, close, attrName, quote, quotedValue, closingQuote, unquotedValue] = step;
		if (close) {
			const end = tagStepPattern.lastIndex;
			return [
				slash ? html.slice(start, end) : tag + raw,
				tagName,
				end,
				!slash && separator.endsWith("/"),
				attributes
			];
		}
		if (quote && !closingQuote) break;
		if (!slash) {
			const value = quote ? quotedValue : unquotedValue;
			const name = asciiLowercase(attrName);
			if (!attributes.has(name)) attributes.set(name, value || "");
			tag += separator + serializeAttribute(tagName, attrName, value, quote, neutralized);
		}
	}
	return [
		tag,
		tagName,
		-1,
		false,
		attributes
	];
}
/**
* Find the end tag of an element whose content is text, as the HTML tokenizer does:
* the first `</` followed by the tag name, and by whitespace, `/` or `>`
*
* @returns The index of the end tag, or -1 when it is not found or not closed in the string
*/
function findTextContentEnd(html, from, tagName) {
	for (let index = html.indexOf("</", from); index !== -1; index = html.indexOf("</", index + 2)) {
		const endTag = readTag(html, index, {});
		if (endTag && endTag[1].toLowerCase() === tagName.toLowerCase()) return endTag[2] === -1 ? -1 : index;
	}
	return -1;
}
/**
* Sanitize the translated HTML
*
* @remarks
* Tags are read with the rules of the HTML tokenizer, so that the sanitizer and browsers agree on
* where each tag and each attribute starts and ends, and every attribute of every start tag is checked.
* What is still open at the end of the string (a tag, a comment, or an element whose content is text,
* like `<textarea>`) becomes text: on the server (SSR), the rest of the page follows the translation,
* and it would be read as a part of what is open.
* For the same reason, the elements are followed as the tree builder of browsers opens and closes them,
* including SVG and MathML: an end tag that closes no element of the translation is removed, the elements
* in the element that an end tag closes are closed before it, and the elements still open at the end are
* closed. A `<form>` that the translation does not close becomes text, because browsers ignore it in a form
* of the page, and `</form>` would close that form.
* An element whose content is text is never written as self-closing, so that browsers read it in
* the same way with the HTML rules and with the rules of SVG and MathML, even where the sanitizer
* does not follow the tree builder (in a table, or when the translation is rendered in an SVG or
* MathML element of the page)
*
* @param html - The translated HTML
* @returns The sanitized HTML
*/
function sanitizeTranslatedHtml(html) {
	const neutralized = {};
	const parts = [];
	const stack = [];
	let index = 0;
	let lessThan;
	while ((lessThan = html.indexOf("<", index)) !== -1) {
		parts.push(html.slice(index, lessThan));
		index = lessThan + 1;
		const read = readTag(html, lessThan, neutralized);
		if (read) {
			const [tag, tagName, end, selfClosing, attributes] = read;
			if (end === -1) {
				neutralized.unclosed = true;
				parts.push(escapeLessThan(html.slice(lessThan)));
				index = html.length;
				break;
			}
			index = end;
			if (tag[1] === "/") {
				const endTags = closeElement(stack, parts, asciiLowercase(tagName));
				if (endTags === void 0) neutralized.closed = true;
				else {
					if (endTags) neutralized.closed = true;
					parts.push(endTags + tag);
				}
			} else if (dangerousElementPattern.test(tagName)) {
				neutralized.element = true;
				parts.push(escapeLessThan(tag));
			} else {
				let content = "";
				let startTag = tag;
				let closed = selfClosing;
				if (textContentElementPattern.test(tagName)) {
					const contentEnd = findTextContentEnd(html, end, tagName);
					if (contentEnd === -1) {
						neutralized.unclosed = true;
						parts.push(escapeLessThan(tag));
						continue;
					}
					content = escapeLessThan(html.slice(end, contentEnd));
					index = contentEnd;
					if (selfClosing) {
						neutralized.selfClosing = true;
						startTag = tag.replace(/\/+>$/, ">");
						closed = false;
					}
				}
				const endTags = openElement(stack, parts, asciiLowercase(tagName), attributes, closed, neutralized);
				if (endTags === void 0) {
					neutralized.closed = true;
					parts.push(escapeLessThan(tag) + content);
				} else parts.push(endTags, startTag + content);
			}
			continue;
		}
		commentPattern.lastIndex = lessThan;
		if (commentPattern.test(html)) {
			parts.push(html.slice(lessThan, commentPattern.lastIndex));
			index = commentPattern.lastIndex;
			continue;
		}
		if (html.startsWith("<!--", lessThan)) neutralized.unclosed = true;
		parts.push("&lt;");
	}
	parts.push(html.slice(index));
	for (let open = stack.length - 1; open >= 0; open--) {
		const element = stack[open];
		neutralized.closed = true;
		if (element.namespace === HTML && element.name === "form") parts[element.part] = escapeLessThan(parts[element.part]);
		else parts.push(`</${element.name}>`);
	}
	if (process.env.NODE_ENV !== "production") {
		if (neutralized.eventHandler) warn("Potentially dangerous event handlers detected in translation. Consider removing onclick, onerror, etc. from your translation messages.");
		if (neutralized.srcdoc) warn("Potentially dangerous srcdoc attribute detected in translation. Consider removing srcdoc from your translation messages.");
		if (neutralized.element) warn("Potentially dangerous element (<base>, <animate>, <set>, <script> or <plaintext>) detected in translation. Consider removing it from your translation messages.");
		if (neutralized.unclosed) warn("Unclosed tag, comment or element (such as <textarea>) detected in translation. Consider closing it in your translation messages.");
		if (neutralized.closed) warn("Unclosed or misnested elements detected in translation. Consider closing every element in the right order in your translation messages.");
		if (neutralized.encoding) warn("A character reference in the encoding of <annotation-xml> detected in translation. Consider writing the encoding without character references in your translation messages.");
		if (neutralized.selfClosing) warn("A self-closing element whose content is text (such as <style/> or <textarea/>) detected in translation. Consider writing its start tag without \"/\" in your translation messages.");
	}
	return parts.join("");
}
var isNotObjectOrIsArray = (val) => !isObject(val) || isArray(val);
function deepCopy(src, des) {
	if (isNotObjectOrIsArray(src) || isNotObjectOrIsArray(des) || des === Object.prototype) throw new Error("Invalid value");
	const stack = [{
		src,
		des
	}];
	while (stack.length) {
		const { src, des } = stack.pop();
		Object.keys(src).forEach((key) => {
			if (key === "__proto__") return;
			const value = src[key];
			if (isArray(value)) {
				const copied = [];
				copied.length = value.length;
				des[key] = copied;
				stack.push({
					src: value,
					des: copied
				});
			} else if (isObject(value)) {
				if (!isObject(des[key]) || isArray(des[key])) des[key] = create$2();
				stack.push({
					src: value,
					des: des[key]
				});
			} else des[key] = value;
		});
	}
}
// node_modules/.pnpm/@intlify+message-compiler@11.4.27/node_modules/@intlify/message-compiler/dist/message-compiler.mjs
/*!
* message-compiler v11.4.27
* (c) 2026 kazuya kawaguchi
* Released under the MIT License.
*/
function createPosition(line, column, offset) {
	return {
		line,
		column,
		offset
	};
}
function createLocation(start, end, source) {
	const loc = {
		start,
		end
	};
	if (source != null) loc.source = source;
	return loc;
}
var CompileErrorCodes = {
	EXPECTED_TOKEN: 1,
	INVALID_TOKEN_IN_PLACEHOLDER: 2,
	UNTERMINATED_SINGLE_QUOTE_IN_PLACEHOLDER: 3,
	UNKNOWN_ESCAPE_SEQUENCE: 4,
	INVALID_UNICODE_ESCAPE_SEQUENCE: 5,
	UNBALANCED_CLOSING_BRACE: 6,
	UNTERMINATED_CLOSING_BRACE: 7,
	EMPTY_PLACEHOLDER: 8,
	NOT_ALLOW_NEST_PLACEHOLDER: 9,
	INVALID_LINKED_FORMAT: 10,
	MUST_HAVE_MESSAGES_IN_PLURAL: 11,
	UNEXPECTED_EMPTY_LINKED_MODIFIER: 12,
	UNEXPECTED_EMPTY_LINKED_KEY: 13,
	UNEXPECTED_LEXICAL_ANALYSIS: 14,
	UNHANDLED_CODEGEN_NODE_TYPE: 15,
	UNHANDLED_MINIFIER_NODE_TYPE: 16
};
/** @internal */
var errorMessages$2 = {
	[CompileErrorCodes.EXPECTED_TOKEN]: `Expected token: '{0}'`,
	[CompileErrorCodes.INVALID_TOKEN_IN_PLACEHOLDER]: `Invalid token in placeholder: '{0}'`,
	[CompileErrorCodes.UNTERMINATED_SINGLE_QUOTE_IN_PLACEHOLDER]: `Unterminated single quote in placeholder`,
	[CompileErrorCodes.UNKNOWN_ESCAPE_SEQUENCE]: `Unknown escape sequence: \\{0}`,
	[CompileErrorCodes.INVALID_UNICODE_ESCAPE_SEQUENCE]: `Invalid unicode escape sequence: {0}`,
	[CompileErrorCodes.UNBALANCED_CLOSING_BRACE]: `Unbalanced closing brace`,
	[CompileErrorCodes.UNTERMINATED_CLOSING_BRACE]: `Unterminated closing brace`,
	[CompileErrorCodes.EMPTY_PLACEHOLDER]: `Empty placeholder`,
	[CompileErrorCodes.NOT_ALLOW_NEST_PLACEHOLDER]: `Not allowed nest placeholder`,
	[CompileErrorCodes.INVALID_LINKED_FORMAT]: `Invalid linked format`,
	[CompileErrorCodes.MUST_HAVE_MESSAGES_IN_PLURAL]: `Plural must have messages`,
	[CompileErrorCodes.UNEXPECTED_EMPTY_LINKED_MODIFIER]: `Unexpected empty linked modifier`,
	[CompileErrorCodes.UNEXPECTED_EMPTY_LINKED_KEY]: `Unexpected empty linked key`,
	[CompileErrorCodes.UNEXPECTED_LEXICAL_ANALYSIS]: `Unexpected lexical analysis in token: '{0}'`,
	[CompileErrorCodes.UNHANDLED_CODEGEN_NODE_TYPE]: `unhandled codegen node type: '{0}'`,
	[CompileErrorCodes.UNHANDLED_MINIFIER_NODE_TYPE]: `unhandled mimifier node type: '{0}'`
};
function createCompileError(code, loc, options = {}) {
	const { domain, messages, args } = options;
	const msg = process.env.NODE_ENV !== "production" ? format$1((messages || errorMessages$2)[code] || "", ...args || []) : code;
	const error = new SyntaxError(String(msg));
	error.code = code;
	if (loc) error.location = loc;
	error.domain = domain;
	return error;
}
/** @internal */
function defaultOnError(error) {
	throw error;
}
var RE_HTML_TAG = /<\/?[\w\s="/.':;#-\/]+>/;
var detectHtmlTag = (source) => RE_HTML_TAG.test(source);
var CHAR_SP = " ";
var CHAR_CR = "\r";
var CHAR_LF = "\n";
var CHAR_LS = String.fromCharCode(8232);
var CHAR_PS = String.fromCharCode(8233);
function createScanner(str) {
	const _buf = str;
	let _index = 0;
	let _line = 1;
	let _column = 1;
	let _peekOffset = 0;
	const isCRLF = (index) => _buf[index] === CHAR_CR && _buf[index + 1] === CHAR_LF;
	const isLF = (index) => _buf[index] === CHAR_LF;
	const isPS = (index) => _buf[index] === CHAR_PS;
	const isLS = (index) => _buf[index] === CHAR_LS;
	const isLineEnd = (index) => isCRLF(index) || isLF(index) || isPS(index) || isLS(index);
	const index = () => _index;
	const line = () => _line;
	const column = () => _column;
	const peekOffset = () => _peekOffset;
	const charAt = (offset) => isCRLF(offset) || isPS(offset) || isLS(offset) ? CHAR_LF : _buf[offset];
	const currentChar = () => charAt(_index);
	const currentPeek = () => charAt(_index + _peekOffset);
	function next() {
		_peekOffset = 0;
		if (isLineEnd(_index)) {
			_line++;
			_column = 0;
		}
		if (isCRLF(_index)) _index++;
		_index++;
		_column++;
		return _buf[_index];
	}
	function peek() {
		if (isCRLF(_index + _peekOffset)) _peekOffset++;
		_peekOffset++;
		return _buf[_index + _peekOffset];
	}
	function reset() {
		_index = 0;
		_line = 1;
		_column = 1;
		_peekOffset = 0;
	}
	function resetPeek(offset = 0) {
		_peekOffset = offset;
	}
	function skipToPeek() {
		const target = _index + _peekOffset;
		while (target !== _index) next();
		_peekOffset = 0;
	}
	return {
		index,
		line,
		column,
		peekOffset,
		charAt,
		currentChar,
		currentPeek,
		next,
		peek,
		reset,
		resetPeek,
		skipToPeek
	};
}
var EOF = void 0;
var TAB = "	";
var LITERAL_DELIMITER = "'";
var ERROR_DOMAIN$3 = "tokenizer";
function createTokenizer(source, options = {}) {
	const location = options.location !== false;
	const _scnr = createScanner(source);
	const currentOffset = () => _scnr.index();
	const currentPosition = () => createPosition(_scnr.line(), _scnr.column(), _scnr.index());
	const _initLoc = currentPosition();
	const _initOffset = currentOffset();
	const _context = {
		currentType: 13,
		offset: _initOffset,
		startLoc: _initLoc,
		endLoc: _initLoc,
		lastType: 13,
		lastOffset: _initOffset,
		lastStartLoc: _initLoc,
		lastEndLoc: _initLoc,
		braceNest: 0,
		inLinked: false,
		text: ""
	};
	const context = () => _context;
	const { onError } = options;
	function emitError(code, pos, offset, ...args) {
		const ctx = context();
		pos.column += offset;
		pos.offset += offset;
		if (onError) {
			const err = createCompileError(code, location ? createLocation(ctx.startLoc, pos) : null, {
				domain: ERROR_DOMAIN$3,
				args
			});
			onError(err);
		}
	}
	function getToken(context, type, value) {
		context.endLoc = currentPosition();
		context.currentType = type;
		const token = { type };
		if (location) token.loc = createLocation(context.startLoc, context.endLoc);
		if (value != null) token.value = value;
		return token;
	}
	const getEndToken = (context) => getToken(context, 13);
	function eat(scnr, ch) {
		if (scnr.currentChar() === ch) {
			scnr.next();
			return ch;
		} else {
			emitError(CompileErrorCodes.EXPECTED_TOKEN, currentPosition(), 0, ch);
			return "";
		}
	}
	function peekSpaces(scnr) {
		let buf = "";
		while (scnr.currentPeek() === CHAR_SP || scnr.currentPeek() === CHAR_LF) {
			buf += scnr.currentPeek();
			scnr.peek();
		}
		return buf;
	}
	function skipSpaces(scnr) {
		const buf = peekSpaces(scnr);
		scnr.skipToPeek();
		return buf;
	}
	function isIdentifierStart(ch) {
		if (ch === EOF) return false;
		const cc = ch.charCodeAt(0);
		return cc >= 97 && cc <= 122 || cc >= 65 && cc <= 90 || cc === 95;
	}
	function isNumberStart(ch) {
		if (ch === EOF) return false;
		const cc = ch.charCodeAt(0);
		return cc >= 48 && cc <= 57;
	}
	function isNamedIdentifierStart(scnr, context) {
		const { currentType } = context;
		if (currentType !== 2) return false;
		peekSpaces(scnr);
		const ret = isIdentifierStart(scnr.currentPeek());
		scnr.resetPeek();
		return ret;
	}
	function isListIdentifierStart(scnr, context) {
		const { currentType } = context;
		if (currentType !== 2) return false;
		peekSpaces(scnr);
		const ret = isNumberStart(scnr.currentPeek() === "-" ? scnr.peek() : scnr.currentPeek());
		scnr.resetPeek();
		return ret;
	}
	function isLiteralStart(scnr, context) {
		const { currentType } = context;
		if (currentType !== 2) return false;
		peekSpaces(scnr);
		const ret = scnr.currentPeek() === LITERAL_DELIMITER;
		scnr.resetPeek();
		return ret;
	}
	function isLinkedDotStart(scnr, context) {
		const { currentType } = context;
		if (currentType !== 7) return false;
		peekSpaces(scnr);
		const ret = scnr.currentPeek() === ".";
		scnr.resetPeek();
		return ret;
	}
	function isLinkedModifierStart(scnr, context) {
		const { currentType } = context;
		if (currentType !== 8) return false;
		peekSpaces(scnr);
		const ret = isIdentifierStart(scnr.currentPeek());
		scnr.resetPeek();
		return ret;
	}
	function isLinkedDelimiterStart(scnr, context) {
		const { currentType } = context;
		if (!(currentType === 7 || currentType === 11)) return false;
		peekSpaces(scnr);
		const ret = scnr.currentPeek() === ":";
		scnr.resetPeek();
		return ret;
	}
	function isLinkedReferStart(scnr, context) {
		const { currentType } = context;
		if (currentType !== 9) return false;
		const fn = () => {
			while (scnr.currentPeek() === CHAR_LF) scnr.peek();
			const ch = scnr.currentPeek();
			if (ch === "{") return isIdentifierStart(scnr.peek());
			else if (ch === "@" || ch === "|" || ch === ":" || ch === "." || ch === CHAR_SP || !ch) return false;
			else return isTextStart(scnr, false);
		};
		const ret = fn();
		scnr.resetPeek();
		return ret;
	}
	function isPluralStart(scnr) {
		peekSpaces(scnr);
		const ret = scnr.currentPeek() === "|";
		scnr.resetPeek();
		return ret;
	}
	function isTextStart(scnr, reset = true) {
		let hasSpace = false;
		let ch = scnr.currentPeek();
		while (ch === CHAR_SP || ch === CHAR_LF) {
			hasSpace = true;
			scnr.peek();
			ch = scnr.currentPeek();
		}
		let ret = true;
		if (ch === "{" || ch === "@" || !ch) ret = hasSpace;
		else if (ch === "|") ret = !hasSpace;
		reset && scnr.resetPeek();
		return ret;
	}
	function takeChar(scnr, fn) {
		const ch = scnr.currentChar();
		if (ch === EOF) return;
		if (fn(ch)) {
			scnr.next();
			return ch;
		}
		return null;
	}
	function isIdentifier(ch) {
		const cc = ch.charCodeAt(0);
		return cc >= 97 && cc <= 122 || cc >= 65 && cc <= 90 || cc >= 48 && cc <= 57 || cc === 95 || cc === 36;
	}
	function takeIdentifierChar(scnr) {
		return takeChar(scnr, isIdentifier);
	}
	function isNamedIdentifier(ch) {
		const cc = ch.charCodeAt(0);
		return cc >= 97 && cc <= 122 || cc >= 65 && cc <= 90 || cc >= 48 && cc <= 57 || cc === 95 || cc === 36 || cc === 45;
	}
	function takeNamedIdentifierChar(scnr) {
		return takeChar(scnr, isNamedIdentifier);
	}
	function isDigit(ch) {
		const cc = ch.charCodeAt(0);
		return cc >= 48 && cc <= 57;
	}
	function takeDigit(scnr) {
		return takeChar(scnr, isDigit);
	}
	function isHexDigit(ch) {
		const cc = ch.charCodeAt(0);
		return cc >= 48 && cc <= 57 || cc >= 65 && cc <= 70 || cc >= 97 && cc <= 102;
	}
	function takeHexDigit(scnr) {
		return takeChar(scnr, isHexDigit);
	}
	function getDigits(scnr) {
		let ch = "";
		let num = "";
		while (ch = takeDigit(scnr)) num += ch;
		return num;
	}
	function readText(scnr) {
		let buf = "";
		while (true) {
			const ch = scnr.currentChar();
			if (ch === "\\") {
				const nextCh = scnr.peek();
				if (nextCh === "{" || nextCh === "}" || nextCh === "@" || nextCh === "|" || nextCh === "\\") {
					buf += ch + nextCh;
					scnr.next();
					scnr.next();
				} else {
					scnr.resetPeek();
					buf += ch;
					scnr.next();
				}
			} else if (ch === "{" || ch === "}" || ch === "@" || ch === "|" || !ch) break;
			else if (ch === CHAR_SP || ch === CHAR_LF) {
				if (isTextStart(scnr)) {
					let c = ch;
					do {
						buf += c;
						scnr.next();
						c = scnr.currentChar();
					} while (c === CHAR_SP || c === CHAR_LF);
				} else if (isPluralStart(scnr)) break;
				else {
					buf += ch;
					scnr.next();
				}
			} else {
				buf += ch;
				scnr.next();
			}
		}
		return buf;
	}
	function readNamedIdentifier(scnr) {
		skipSpaces(scnr);
		let ch = "";
		let name = "";
		while (ch = takeNamedIdentifierChar(scnr)) name += ch;
		const currentChar = scnr.currentChar();
		if (currentChar && currentChar !== "}" && currentChar !== EOF && currentChar !== CHAR_SP && currentChar !== CHAR_LF && currentChar !== "　") {
			const invalidPart = readInvalidIdentifier(scnr);
			emitError(CompileErrorCodes.INVALID_TOKEN_IN_PLACEHOLDER, currentPosition(), 0, name + invalidPart);
			return name + invalidPart;
		}
		if (scnr.currentChar() === EOF) emitError(CompileErrorCodes.UNTERMINATED_CLOSING_BRACE, currentPosition(), 0);
		return name;
	}
	function readListIdentifier(scnr) {
		skipSpaces(scnr);
		let value = "";
		if (scnr.currentChar() === "-") {
			scnr.next();
			value += `-${getDigits(scnr)}`;
		} else value += getDigits(scnr);
		if (scnr.currentChar() === EOF) emitError(CompileErrorCodes.UNTERMINATED_CLOSING_BRACE, currentPosition(), 0);
		return value;
	}
	function isLiteral(ch) {
		return ch !== LITERAL_DELIMITER && ch !== CHAR_LF;
	}
	function readLiteral(scnr) {
		skipSpaces(scnr);
		eat(scnr, `\'`);
		let ch = "";
		let literal = "";
		while (ch = takeChar(scnr, isLiteral)) if (ch === "\\") literal += readEscapeSequence(scnr);
		else literal += ch;
		const current = scnr.currentChar();
		if (current === CHAR_LF || current === EOF) {
			emitError(CompileErrorCodes.UNTERMINATED_SINGLE_QUOTE_IN_PLACEHOLDER, currentPosition(), 0);
			if (current === CHAR_LF) {
				scnr.next();
				eat(scnr, `\'`);
			}
			return literal;
		}
		eat(scnr, `\'`);
		return literal;
	}
	function readEscapeSequence(scnr) {
		const ch = scnr.currentChar();
		switch (ch) {
			case "\\":
			case `\'`:
				scnr.next();
				return `\\${ch}`;
			case "u": return readUnicodeEscapeSequence(scnr, ch, 4);
			case "U": return readUnicodeEscapeSequence(scnr, ch, 6);
			default:
				emitError(CompileErrorCodes.UNKNOWN_ESCAPE_SEQUENCE, currentPosition(), 0, ch);
				return "";
		}
	}
	function readUnicodeEscapeSequence(scnr, unicode, digits) {
		eat(scnr, unicode);
		let sequence = "";
		for (let i = 0; i < digits; i++) {
			const ch = takeHexDigit(scnr);
			if (!ch) {
				emitError(CompileErrorCodes.INVALID_UNICODE_ESCAPE_SEQUENCE, currentPosition(), 0, `\\${unicode}${sequence}${scnr.currentChar()}`);
				break;
			}
			sequence += ch;
		}
		return `\\${unicode}${sequence}`;
	}
	function isInvalidIdentifier(ch) {
		return ch !== "{" && ch !== "}" && ch !== CHAR_SP && ch !== CHAR_LF;
	}
	function readInvalidIdentifier(scnr) {
		skipSpaces(scnr);
		let ch = "";
		let identifiers = "";
		while (ch = takeChar(scnr, isInvalidIdentifier)) identifiers += ch;
		return identifiers;
	}
	function readLinkedModifier(scnr) {
		let ch = "";
		let name = "";
		while (ch = takeIdentifierChar(scnr)) name += ch;
		return name;
	}
	function isLinkedKeyChar(ch) {
		return !(ch === "{" || ch === "@" || ch === "|" || ch === "(" || ch === ")" || ch === CHAR_SP || ch === TAB || ch === CHAR_LF);
	}
	function readLinkedRefer(scnr) {
		while (scnr.currentChar() === TAB) scnr.next();
		let buf = "";
		let ch;
		while ((ch = scnr.currentChar()) && isLinkedKeyChar(ch)) {
			buf += ch;
			scnr.next();
		}
		return buf;
	}
	function readPlural(scnr) {
		skipSpaces(scnr);
		const plural = eat(scnr, "|");
		skipSpaces(scnr);
		return plural;
	}
	function readTokenInPlaceholder(scnr, context) {
		let token = null;
		switch (scnr.currentChar()) {
			case "{":
				if (context.braceNest >= 1) emitError(CompileErrorCodes.NOT_ALLOW_NEST_PLACEHOLDER, currentPosition(), 0);
				scnr.next();
				token = getToken(context, 2, "{");
				skipSpaces(scnr);
				context.braceNest++;
				return token;
			case "}":
				if (context.braceNest > 0 && context.currentType === 2) emitError(CompileErrorCodes.EMPTY_PLACEHOLDER, currentPosition(), 0);
				scnr.next();
				token = getToken(context, 3, "}");
				context.braceNest--;
				context.braceNest > 0 && skipSpaces(scnr);
				if (context.inLinked && context.braceNest === 0) context.inLinked = false;
				return token;
			case "@":
				if (context.braceNest > 0) emitError(CompileErrorCodes.UNTERMINATED_CLOSING_BRACE, currentPosition(), 0);
				token = readTokenInLinked(scnr, context) || getEndToken(context);
				context.braceNest = 0;
				return token;
			default: {
				let validNamedIdentifier = true;
				let validListIdentifier = true;
				let validLiteral = true;
				if (isPluralStart(scnr)) {
					if (context.braceNest > 0) emitError(CompileErrorCodes.UNTERMINATED_CLOSING_BRACE, currentPosition(), 0);
					token = getToken(context, 1, readPlural(scnr));
					context.braceNest = 0;
					context.inLinked = false;
					return token;
				}
				if (context.braceNest > 0 && (context.currentType === 4 || context.currentType === 5 || context.currentType === 6)) {
					emitError(CompileErrorCodes.UNTERMINATED_CLOSING_BRACE, currentPosition(), 0);
					context.braceNest = 0;
					return readToken(scnr, context);
				}
				if (validNamedIdentifier = isNamedIdentifierStart(scnr, context)) {
					token = getToken(context, 4, readNamedIdentifier(scnr));
					skipSpaces(scnr);
					return token;
				}
				if (validListIdentifier = isListIdentifierStart(scnr, context)) {
					token = getToken(context, 5, readListIdentifier(scnr));
					skipSpaces(scnr);
					return token;
				}
				if (validLiteral = isLiteralStart(scnr, context)) {
					token = getToken(context, 6, readLiteral(scnr));
					skipSpaces(scnr);
					return token;
				}
				if (!validNamedIdentifier && !validListIdentifier && !validLiteral) {
					token = getToken(context, 12, readInvalidIdentifier(scnr));
					emitError(CompileErrorCodes.INVALID_TOKEN_IN_PLACEHOLDER, currentPosition(), 0, token.value);
					skipSpaces(scnr);
					return token;
				}
				break;
			}
		}
		return token;
	}
	function readTokenInLinked(scnr, context) {
		const { currentType } = context;
		let token = null;
		const ch = scnr.currentChar();
		if ((currentType === 7 || currentType === 8 || currentType === 11 || currentType === 9) && (ch === CHAR_LF || ch === CHAR_SP)) emitError(CompileErrorCodes.INVALID_LINKED_FORMAT, currentPosition(), 0);
		switch (ch) {
			case "@":
				scnr.next();
				token = getToken(context, 7, "@");
				context.inLinked = true;
				return token;
			case ".":
				skipSpaces(scnr);
				scnr.next();
				return getToken(context, 8, ".");
			case ":":
				skipSpaces(scnr);
				scnr.next();
				return getToken(context, 9, ":");
			default:
				if (isPluralStart(scnr)) {
					token = getToken(context, 1, readPlural(scnr));
					context.braceNest = 0;
					context.inLinked = false;
					return token;
				}
				if (isLinkedDotStart(scnr, context) || isLinkedDelimiterStart(scnr, context)) {
					skipSpaces(scnr);
					return readTokenInLinked(scnr, context);
				}
				if (isLinkedModifierStart(scnr, context)) {
					skipSpaces(scnr);
					return getToken(context, 11, readLinkedModifier(scnr));
				}
				if (isLinkedReferStart(scnr, context)) {
					skipSpaces(scnr);
					if (ch === "{") return readTokenInPlaceholder(scnr, context) || token;
					else return getToken(context, 10, readLinkedRefer(scnr));
				}
				if (currentType === 7) emitError(CompileErrorCodes.INVALID_LINKED_FORMAT, currentPosition(), 0);
				context.braceNest = 0;
				context.inLinked = false;
				return readToken(scnr, context);
		}
	}
	function readToken(scnr, context) {
		let token = { type: 13 };
		if (context.braceNest > 0) return readTokenInPlaceholder(scnr, context) || getEndToken(context);
		if (context.inLinked) return readTokenInLinked(scnr, context) || getEndToken(context);
		switch (scnr.currentChar()) {
			case "{": return readTokenInPlaceholder(scnr, context) || getEndToken(context);
			case "}":
				emitError(CompileErrorCodes.UNBALANCED_CLOSING_BRACE, currentPosition(), 0);
				scnr.next();
				return getToken(context, 3, "}");
			case "@": return readTokenInLinked(scnr, context) || getEndToken(context);
			default:
				if (isPluralStart(scnr)) {
					token = getToken(context, 1, readPlural(scnr));
					context.braceNest = 0;
					context.inLinked = false;
					return token;
				}
				if (isTextStart(scnr)) return getToken(context, 0, readText(scnr));
		}
		return token;
	}
	function nextToken() {
		const { currentType, offset, startLoc, endLoc } = _context;
		_context.lastType = currentType;
		_context.lastOffset = offset;
		_context.lastStartLoc = startLoc;
		_context.lastEndLoc = endLoc;
		_context.offset = currentOffset();
		_context.startLoc = currentPosition();
		if (_scnr.currentChar() === EOF) return getToken(_context, 13);
		return readToken(_scnr, _context);
	}
	return {
		nextToken,
		currentOffset,
		currentPosition,
		context
	};
}
var ERROR_DOMAIN$2 = "parser";
var KNOWN_ESCAPES = /(?:\\\\|\\'|\\u([0-9a-fA-F]{4})|\\U([0-9a-fA-F]{6}))/g;
var TEXT_ESCAPES = /\\([\\@{}|])/g;
function fromTextEscapeSequence(_match, char) {
	return char;
}
function fromEscapeSequence(match, codePoint4, codePoint6) {
	switch (match) {
		case `\\\\`: return `\\`;
		case `\\\'`: return `\'`;
		default: {
			const codePoint = parseInt(codePoint4 || codePoint6, 16);
			if (codePoint <= 55295 || codePoint >= 57344) return String.fromCodePoint(codePoint);
			return "�";
		}
	}
}
function createParser(options = {}) {
	const location = options.location !== false;
	const { onError } = options;
	function emitError(tokenzer, code, start, offset, ...args) {
		const end = tokenzer.currentPosition();
		end.offset += offset;
		end.column += offset;
		if (onError) {
			const err = createCompileError(code, location ? createLocation(start, end) : null, {
				domain: ERROR_DOMAIN$2,
				args
			});
			onError(err);
		}
	}
	function startNode(type, offset, loc) {
		const node = { type };
		if (location) {
			node.start = offset;
			node.end = offset;
			node.loc = {
				start: loc,
				end: loc
			};
		}
		return node;
	}
	function endNode(node, offset, pos, type) {
		if (location) {
			node.end = offset;
			if (node.loc) node.loc.end = pos;
		}
	}
	function parseText(tokenizer, value) {
		const context = tokenizer.context();
		const node = startNode(3, context.offset, context.startLoc);
		node.value = value.replace(TEXT_ESCAPES, fromTextEscapeSequence);
		endNode(node, tokenizer.currentOffset(), tokenizer.currentPosition());
		return node;
	}
	function parseList(tokenizer, index) {
		const { lastOffset: offset, lastStartLoc: loc } = tokenizer.context();
		const node = startNode(5, offset, loc);
		node.index = parseInt(index, 10);
		tokenizer.nextToken();
		endNode(node, tokenizer.currentOffset(), tokenizer.currentPosition());
		return node;
	}
	function parseNamed(tokenizer, key) {
		const { lastOffset: offset, lastStartLoc: loc } = tokenizer.context();
		const node = startNode(4, offset, loc);
		node.key = key;
		tokenizer.nextToken();
		endNode(node, tokenizer.currentOffset(), tokenizer.currentPosition());
		return node;
	}
	function parseLiteral(tokenizer, value) {
		const { lastOffset: offset, lastStartLoc: loc } = tokenizer.context();
		const node = startNode(9, offset, loc);
		node.value = value.replace(KNOWN_ESCAPES, fromEscapeSequence);
		tokenizer.nextToken();
		endNode(node, tokenizer.currentOffset(), tokenizer.currentPosition());
		return node;
	}
	function parseLinkedModifier(tokenizer) {
		const token = tokenizer.nextToken();
		const context = tokenizer.context();
		const { lastOffset: offset, lastStartLoc: loc } = context;
		const node = startNode(8, offset, loc);
		if (token.type !== 11) {
			emitError(tokenizer, CompileErrorCodes.UNEXPECTED_EMPTY_LINKED_MODIFIER, context.lastStartLoc, 0);
			node.value = "";
			endNode(node, offset, loc);
			return {
				nextConsumeToken: token,
				node
			};
		}
		if (token.value == null) emitError(tokenizer, CompileErrorCodes.UNEXPECTED_LEXICAL_ANALYSIS, context.lastStartLoc, 0, getTokenCaption(token));
		node.value = token.value || "";
		endNode(node, tokenizer.currentOffset(), tokenizer.currentPosition());
		return { node };
	}
	function parseLinkedKey(tokenizer, value) {
		const context = tokenizer.context();
		const node = startNode(7, context.offset, context.startLoc);
		node.value = value;
		endNode(node, tokenizer.currentOffset(), tokenizer.currentPosition());
		return node;
	}
	function parseLinked(tokenizer) {
		const context = tokenizer.context();
		const linkedNode = startNode(6, context.offset, context.startLoc);
		let token = tokenizer.nextToken();
		if (token.type === 8) {
			const parsed = parseLinkedModifier(tokenizer);
			linkedNode.modifier = parsed.node;
			token = parsed.nextConsumeToken || tokenizer.nextToken();
		}
		if (token.type !== 9) emitError(tokenizer, CompileErrorCodes.UNEXPECTED_LEXICAL_ANALYSIS, context.lastStartLoc, 0, getTokenCaption(token));
		token = tokenizer.nextToken();
		if (token.type === 2) token = tokenizer.nextToken();
		switch (token.type) {
			case 10:
				if (token.value == null) emitError(tokenizer, CompileErrorCodes.UNEXPECTED_LEXICAL_ANALYSIS, context.lastStartLoc, 0, getTokenCaption(token));
				linkedNode.key = parseLinkedKey(tokenizer, token.value || "");
				break;
			case 4:
				if (token.value == null) emitError(tokenizer, CompileErrorCodes.UNEXPECTED_LEXICAL_ANALYSIS, context.lastStartLoc, 0, getTokenCaption(token));
				linkedNode.key = parseNamed(tokenizer, token.value || "");
				break;
			case 5:
				if (token.value == null) emitError(tokenizer, CompileErrorCodes.UNEXPECTED_LEXICAL_ANALYSIS, context.lastStartLoc, 0, getTokenCaption(token));
				linkedNode.key = parseList(tokenizer, token.value || "");
				break;
			case 6:
				if (token.value == null) emitError(tokenizer, CompileErrorCodes.UNEXPECTED_LEXICAL_ANALYSIS, context.lastStartLoc, 0, getTokenCaption(token));
				linkedNode.key = parseLiteral(tokenizer, token.value || "");
				break;
			default: {
				emitError(tokenizer, CompileErrorCodes.UNEXPECTED_EMPTY_LINKED_KEY, context.lastStartLoc, 0);
				const nextContext = tokenizer.context();
				const emptyLinkedKeyNode = startNode(7, nextContext.offset, nextContext.startLoc);
				emptyLinkedKeyNode.value = "";
				endNode(emptyLinkedKeyNode, nextContext.offset, nextContext.startLoc);
				linkedNode.key = emptyLinkedKeyNode;
				endNode(linkedNode, nextContext.offset, nextContext.startLoc);
				return {
					nextConsumeToken: token,
					node: linkedNode
				};
			}
		}
		endNode(linkedNode, tokenizer.currentOffset(), tokenizer.currentPosition());
		return { node: linkedNode };
	}
	function parseMessage(tokenizer) {
		const context = tokenizer.context();
		const node = startNode(2, context.currentType === 1 ? tokenizer.currentOffset() : context.offset, context.currentType === 1 ? context.endLoc : context.startLoc);
		node.items = [];
		let nextToken = null;
		do {
			const token = nextToken || tokenizer.nextToken();
			nextToken = null;
			switch (token.type) {
				case 0:
					if (token.value == null) emitError(tokenizer, CompileErrorCodes.UNEXPECTED_LEXICAL_ANALYSIS, context.lastStartLoc, 0, getTokenCaption(token));
					node.items.push(parseText(tokenizer, token.value || ""));
					break;
				case 5:
					if (token.value == null) emitError(tokenizer, CompileErrorCodes.UNEXPECTED_LEXICAL_ANALYSIS, context.lastStartLoc, 0, getTokenCaption(token));
					node.items.push(parseList(tokenizer, token.value || ""));
					break;
				case 4:
					if (token.value == null) emitError(tokenizer, CompileErrorCodes.UNEXPECTED_LEXICAL_ANALYSIS, context.lastStartLoc, 0, getTokenCaption(token));
					node.items.push(parseNamed(tokenizer, token.value || ""));
					break;
				case 6:
					if (token.value == null) emitError(tokenizer, CompileErrorCodes.UNEXPECTED_LEXICAL_ANALYSIS, context.lastStartLoc, 0, getTokenCaption(token));
					node.items.push(parseLiteral(tokenizer, token.value || ""));
					break;
				case 7: {
					const parsed = parseLinked(tokenizer);
					node.items.push(parsed.node);
					nextToken = parsed.nextConsumeToken || null;
					break;
				}
			}
		} while (context.currentType !== 13 && context.currentType !== 1);
		endNode(node, context.currentType === 1 ? context.lastOffset : tokenizer.currentOffset(), context.currentType === 1 ? context.lastEndLoc : tokenizer.currentPosition());
		return node;
	}
	function parsePlural(tokenizer, offset, loc, msgNode) {
		const context = tokenizer.context();
		let hasEmptyMessage = msgNode.items.length === 0;
		const node = startNode(1, offset, loc);
		node.cases = [];
		node.cases.push(msgNode);
		do {
			const msg = parseMessage(tokenizer);
			if (!hasEmptyMessage) hasEmptyMessage = msg.items.length === 0;
			node.cases.push(msg);
		} while (context.currentType !== 13);
		if (hasEmptyMessage) emitError(tokenizer, CompileErrorCodes.MUST_HAVE_MESSAGES_IN_PLURAL, loc, 0);
		endNode(node, tokenizer.currentOffset(), tokenizer.currentPosition());
		return node;
	}
	function parseResource(tokenizer) {
		const context = tokenizer.context();
		const { offset, startLoc } = context;
		const msgNode = parseMessage(tokenizer);
		if (context.currentType === 13) return msgNode;
		else return parsePlural(tokenizer, offset, startLoc, msgNode);
	}
	function parse(source) {
		const tokenizer = createTokenizer(source, assign({}, options));
		const context = tokenizer.context();
		const node = startNode(0, context.offset, context.startLoc);
		if (location && node.loc) node.loc.source = source;
		node.body = parseResource(tokenizer);
		if (options.onCacheKey) node.cacheKey = options.onCacheKey(source);
		if (context.currentType !== 13) emitError(tokenizer, CompileErrorCodes.UNEXPECTED_LEXICAL_ANALYSIS, context.lastStartLoc, 0, source[context.offset] || "");
		endNode(node, tokenizer.currentOffset(), tokenizer.currentPosition());
		return node;
	}
	return { parse };
}
function getTokenCaption(token) {
	if (token.type === 13) return "EOF";
	const name = (token.value || "").replace(/\r?\n/gu, "\\n");
	return name.length > 10 ? name.slice(0, 9) + "…" : name;
}
function createTransformer(ast, options = {}) {
	const _context = {
		ast,
		helpers: /* @__PURE__ */ new Set()
	};
	const context = () => _context;
	const helper = (name) => {
		_context.helpers.add(name);
		return name;
	};
	return {
		context,
		helper
	};
}
function traverseNodes(nodes, transformer) {
	for (let i = 0; i < nodes.length; i++) traverseNode(nodes[i], transformer);
}
function traverseNode(node, transformer) {
	switch (node.type) {
		case 1:
			traverseNodes(node.cases, transformer);
			transformer.helper("plural");
			break;
		case 2:
			traverseNodes(node.items, transformer);
			break;
		case 6:
			traverseNode(node.key, transformer);
			transformer.helper("linked");
			transformer.helper("type");
			break;
		case 5:
			transformer.helper("interpolate");
			transformer.helper("list");
			break;
		case 4:
			transformer.helper("interpolate");
			transformer.helper("named");
	}
}
function transform(ast, options = {}) {
	const transformer = createTransformer(ast);
	transformer.helper("normalize");
	ast.body && traverseNode(ast.body, transformer);
	const context = transformer.context();
	ast.helpers = Array.from(context.helpers);
}
function optimize(ast) {
	const body = ast.body;
	if (body.type === 2) optimizeMessageNode(body);
	else body.cases.forEach((c) => optimizeMessageNode(c));
	return ast;
}
function optimizeMessageNode(message) {
	if (message.items.length === 1) {
		const item = message.items[0];
		if (item.type === 3 || item.type === 9) {
			message.static = item.value;
			delete item.value;
		}
	} else {
		const values = [];
		for (let i = 0; i < message.items.length; i++) {
			const item = message.items[i];
			if (!(item.type === 3 || item.type === 9)) break;
			if (item.value == null) break;
			values.push(item.value);
		}
		if (values.length === message.items.length) {
			message.static = join(values);
			for (let i = 0; i < message.items.length; i++) {
				const item = message.items[i];
				if (item.type === 3 || item.type === 9) delete item.value;
			}
		}
	}
}
var ERROR_DOMAIN$1 = "minifier";
function minify(node) {
	node.t = node.type;
	switch (node.type) {
		case 0: {
			const resource = node;
			minify(resource.body);
			resource.b = resource.body;
			delete resource.body;
			break;
		}
		case 1: {
			const plural = node;
			const cases = plural.cases;
			for (let i = 0; i < cases.length; i++) minify(cases[i]);
			plural.c = cases;
			delete plural.cases;
			break;
		}
		case 2: {
			const message = node;
			const items = message.items;
			for (let i = 0; i < items.length; i++) minify(items[i]);
			message.i = items;
			delete message.items;
			if (message.static) {
				message.s = message.static;
				delete message.static;
			}
			break;
		}
		case 3:
		case 9:
		case 8:
		case 7: {
			const valueNode = node;
			if (valueNode.value) {
				valueNode.v = valueNode.value;
				delete valueNode.value;
			}
			break;
		}
		case 6: {
			const linked = node;
			minify(linked.key);
			linked.k = linked.key;
			delete linked.key;
			if (linked.modifier) {
				minify(linked.modifier);
				linked.m = linked.modifier;
				delete linked.modifier;
			}
			break;
		}
		case 5: {
			const list = node;
			list.i = list.index;
			delete list.index;
			break;
		}
		case 4: {
			const named = node;
			named.k = named.key;
			delete named.key;
			break;
		}
		default: if (process.env.NODE_ENV !== "production") throw createCompileError(CompileErrorCodes.UNHANDLED_MINIFIER_NODE_TYPE, null, {
			domain: ERROR_DOMAIN$1,
			args: [node.type]
		});
	}
	delete node.type;
}
var ERROR_DOMAIN = "parser";
function createCodeGenerator(ast, options) {
	const { filename, breakLineCode, needIndent: _needIndent } = options;
	const location = options.location !== false;
	const _context = {
		filename,
		code: "",
		column: 1,
		line: 1,
		offset: 0,
		map: void 0,
		breakLineCode,
		needIndent: _needIndent,
		indentLevel: 0
	};
	if (location && ast.loc) _context.source = ast.loc.source;
	const context = () => _context;
	function push(code, node) {
		_context.code += code;
	}
	function _newline(n, withBreakLine = true) {
		const _breakLineCode = withBreakLine ? breakLineCode : "";
		push(_needIndent ? _breakLineCode + `  `.repeat(n) : _breakLineCode);
	}
	function indent(withNewLine = true) {
		const level = ++_context.indentLevel;
		withNewLine && _newline(level);
	}
	function deindent(withNewLine = true) {
		const level = --_context.indentLevel;
		withNewLine && _newline(level);
	}
	function newline() {
		_newline(_context.indentLevel);
	}
	const helper = (key) => `_${key}`;
	const needIndent = () => _context.needIndent;
	return {
		context,
		push,
		indent,
		deindent,
		newline,
		helper,
		needIndent
	};
}
function generateLinkedNode(generator, node) {
	const { helper } = generator;
	generator.push(`${helper("linked")}(`);
	generateNode(generator, node.key);
	if (node.modifier) {
		generator.push(`, `);
		generateNode(generator, node.modifier);
		generator.push(`, _type`);
	} else generator.push(`, undefined, _type`);
	generator.push(`)`);
}
function generateMessageNode(generator, node) {
	const { helper, needIndent } = generator;
	generator.push(`${helper("normalize")}([`);
	generator.indent(needIndent());
	const length = node.items.length;
	for (let i = 0; i < length; i++) {
		generateNode(generator, node.items[i]);
		if (i === length - 1) break;
		generator.push(", ");
	}
	generator.deindent(needIndent());
	generator.push("])");
}
function generatePluralNode(generator, node) {
	const { helper, needIndent } = generator;
	if (node.cases.length > 1) {
		generator.push(`${helper("plural")}([`);
		generator.indent(needIndent());
		const length = node.cases.length;
		for (let i = 0; i < length; i++) {
			generateNode(generator, node.cases[i]);
			if (i === length - 1) break;
			generator.push(", ");
		}
		generator.deindent(needIndent());
		generator.push(`])`);
	}
}
function generateResource(generator, node) {
	if (node.body) generateNode(generator, node.body);
	else generator.push("null");
}
function generateNode(generator, node) {
	const { helper } = generator;
	switch (node.type) {
		case 0:
			generateResource(generator, node);
			break;
		case 1:
			generatePluralNode(generator, node);
			break;
		case 2:
			generateMessageNode(generator, node);
			break;
		case 6:
			generateLinkedNode(generator, node);
			break;
		case 8:
			generator.push(JSON.stringify(node.value), node);
			break;
		case 7:
			generator.push(JSON.stringify(node.value), node);
			break;
		case 5:
			generator.push(`${helper("interpolate")}(${helper("list")}(${node.index}))`, node);
			break;
		case 4:
			generator.push(`${helper("interpolate")}(${helper("named")}(${JSON.stringify(node.key)}))`, node);
			break;
		case 9:
			generator.push(JSON.stringify(node.value), node);
			break;
		case 3:
			generator.push(JSON.stringify(node.value), node);
			break;
		default: if (process.env.NODE_ENV !== "production") throw createCompileError(CompileErrorCodes.UNHANDLED_CODEGEN_NODE_TYPE, null, {
			domain: ERROR_DOMAIN,
			args: [node.type]
		});
	}
}
var generate = (ast, options = {}) => {
	const mode = isString(options.mode) ? options.mode : "normal";
	const filename = isString(options.filename) ? options.filename : "message.intl";
	options.sourceMap;
	const breakLineCode = options.breakLineCode != null ? options.breakLineCode : mode === "arrow" ? ";" : "\n";
	const needIndent = options.needIndent ? options.needIndent : mode !== "arrow";
	const helpers = ast.helpers || [];
	const generator = createCodeGenerator(ast, {
		filename,
		breakLineCode,
		needIndent
	});
	generator.push(mode === "normal" ? `function __msg__ (ctx) {` : `(ctx) => {`);
	generator.indent(needIndent);
	if (helpers.length > 0) {
		generator.push(`const { ${join(helpers.map((s) => `${s}: _${s}`), ", ")} } = ctx`);
		generator.newline();
	}
	generator.push(`return `);
	generateNode(generator, ast);
	generator.deindent(needIndent);
	generator.push(`}`);
	delete ast.helpers;
	const { code, map } = generator.context();
	return {
		ast,
		code,
		map: map ? map.toJSON() : void 0
	};
};
function baseCompile$1(source, options = {}) {
	const assignedOptions = assign({}, options);
	const jit = !!assignedOptions.jit;
	const enalbeMinify = !!assignedOptions.minify;
	const enambeOptimize = assignedOptions.optimize == null ? true : assignedOptions.optimize;
	const ast = createParser(assignedOptions).parse(source);
	if (!jit) {
		transform(ast, assignedOptions);
		return generate(ast, assignedOptions);
	} else {
		enambeOptimize && optimize(ast);
		enalbeMinify && minify(ast);
		return {
			ast,
			code: ""
		};
	}
}
// node_modules/.pnpm/@intlify+core-base@11.4.27/node_modules/@intlify/core-base/dist/core-base.mjs
/*!
* core-base v11.4.27
* (c) 2026 kazuya kawaguchi
* Released under the MIT License.
*/
/**
* This is only called in esm-bundler builds.
* istanbul-ignore-next
*/
function initFeatureFlags$1() {
	if (typeof __INTLIFY_PROD_DEVTOOLS__ !== "boolean") getGlobalThis().__INTLIFY_PROD_DEVTOOLS__ = false;
	if (typeof __INTLIFY_DROP_MESSAGE_COMPILER__ !== "boolean") getGlobalThis().__INTLIFY_DROP_MESSAGE_COMPILER__ = false;
}
function isMessageAST(val) {
	return isObject(val) && resolveType(val) === 0 && (hasOwn(val, "b") || hasOwn(val, "body"));
}
var PROPS_BODY = ["b", "body"];
function resolveBody(node) {
	return resolveProps(node, PROPS_BODY);
}
var PROPS_CASES = ["c", "cases"];
function resolveCases(node) {
	return resolveProps(node, PROPS_CASES, []);
}
var PROPS_STATIC = ["s", "static"];
function resolveStatic(node) {
	return resolveProps(node, PROPS_STATIC);
}
var PROPS_ITEMS = ["i", "items"];
function resolveItems(node) {
	return resolveProps(node, PROPS_ITEMS, []);
}
var PROPS_TYPE = ["t", "type"];
function resolveType(node) {
	return resolveProps(node, PROPS_TYPE);
}
var PROPS_VALUE = ["v", "value"];
function resolveValue$1(node, type) {
	const resolved = resolveProps(node, PROPS_VALUE);
	if (resolved != null) return resolved;
	else throw createUnhandleNodeError(type);
}
var PROPS_MODIFIER = ["m", "modifier"];
function resolveLinkedModifier(node) {
	return resolveProps(node, PROPS_MODIFIER);
}
var PROPS_KEY = ["k", "key"];
function resolveLinkedKey(node) {
	const resolved = resolveProps(node, PROPS_KEY);
	if (resolved) return resolved;
	else throw createUnhandleNodeError(6);
}
function resolveProps(node, props, defaultValue) {
	for (let i = 0; i < props.length; i++) {
		const prop = props[i];
		if (hasOwn(node, prop) && node[prop] != null) return node[prop];
	}
	return defaultValue;
}
var AST_NODE_PROPS_KEYS = [
	...PROPS_BODY,
	...PROPS_CASES,
	...PROPS_STATIC,
	...PROPS_ITEMS,
	...PROPS_KEY,
	...PROPS_MODIFIER,
	...PROPS_VALUE,
	...PROPS_TYPE,
	"start",
	"end",
	"loc",
	"cacheKey"
];
function createUnhandleNodeError(type) {
	return /* @__PURE__ */ new Error(`unhandled node type: ${type}`);
}
function format(ast) {
	const msg = (ctx) => formatParts(ctx, ast);
	return msg;
}
function formatParts(ctx, ast) {
	const body = resolveBody(ast);
	if (body == null) throw createUnhandleNodeError(0);
	if (resolveType(body) === 1) {
		const cases = resolveCases(body);
		return ctx.plural(cases.reduce((messages, c) => [...messages, formatMessageParts(ctx, c)], []));
	} else return formatMessageParts(ctx, body);
}
function formatMessageParts(ctx, node) {
	const static_ = resolveStatic(node);
	if (static_ != null) return ctx.type === "text" ? static_ : ctx.normalize([static_]);
	else {
		const messages = resolveItems(node).reduce((acm, c) => [...acm, formatMessagePart(ctx, c)], []);
		return ctx.normalize(messages);
	}
}
function formatMessagePart(ctx, node) {
	const type = resolveType(node);
	switch (type) {
		case 3: return resolveValue$1(node, type);
		case 9: return resolveValue$1(node, type);
		case 4: {
			const named = node;
			if (hasOwn(named, "k") && named.k) return ctx.interpolate(ctx.named(named.k));
			if (hasOwn(named, "key") && named.key) return ctx.interpolate(ctx.named(named.key));
			throw createUnhandleNodeError(type);
		}
		case 5: {
			const list = node;
			if (hasOwn(list, "i") && isNumber(list.i)) return ctx.interpolate(ctx.list(list.i));
			if (hasOwn(list, "index") && isNumber(list.index)) return ctx.interpolate(ctx.list(list.index));
			throw createUnhandleNodeError(type);
		}
		case 6: {
			const linked = node;
			const modifier = resolveLinkedModifier(linked);
			const key = resolveLinkedKey(linked);
			return ctx.linked(formatMessagePart(ctx, key), modifier ? formatMessagePart(ctx, modifier) : void 0, ctx.type);
		}
		case 7: return resolveValue$1(node, type);
		case 8: return resolveValue$1(node, type);
		default: throw new Error(`unhandled node on format message part: ${type}`);
	}
}
var StaticMessageSymbol = /* #__PURE__*/ Symbol("__staticMessage");
var WARN_MESSAGE = `Detected HTML in '{source}' message. Recommend not using HTML messages to avoid XSS.`;
function checkHtmlMessage(source, warnHtmlMessage) {
	if (warnHtmlMessage && detectHtmlTag(source)) warn(format$1(WARN_MESSAGE, { source }));
}
var compileCache = create$2();
var sourceCompileCache = /* @__PURE__ */ new Map();
var ownKeyCompileCache = /* @__PURE__ */ new Map();
var ownKeySources = [];
var ownKeySourceIndex = 0;
var MAX_OWN_KEY_CACHE_SIZE = 1e4;
var MAX_OWN_KEY_SOURCE_LENGTH = 256;
function markStaticMessage(msg, ast) {
	const body = resolveBody(ast);
	if (body != null && resolveType(body) !== 1) {
		const text = resolveStatic(body);
		if (isString(text)) msg[StaticMessageSymbol] = text;
	}
	return msg;
}
function baseCompile(message, options = {}) {
	let detectError = false;
	const onError = options.onError || defaultOnError;
	options.onError = (err) => {
		detectError = true;
		onError(err);
	};
	return {
		...baseCompile$1(message, options),
		detectError
	};
}
/* #__NO_SIDE_EFFECTS__ */
function compile(message, context) {
	if (!__INTLIFY_DROP_MESSAGE_COMPILER__ && isString(message)) {
		const warnHtmlMessage = isBoolean(context.warnHtmlMessage) ? context.warnHtmlMessage : true;
		process.env.NODE_ENV !== "production" && checkHtmlMessage(message, warnHtmlMessage);
		const ownKey = context.key === message;
		const cached = (ownKey ? ownKeyCompileCache : sourceCompileCache).get(message);
		if (cached) return cached;
		const { ast, detectError } = baseCompile(message, {
			...context,
			location: process.env.NODE_ENV !== "production",
			jit: true
		});
		const msg = format(ast);
		if (!detectError) {
			const compiled = markStaticMessage(msg, ast);
			if (!ownKey) sourceCompileCache.set(message, compiled);
			else if (message.length <= MAX_OWN_KEY_SOURCE_LENGTH) {
				const oldest = ownKeySources[ownKeySourceIndex];
				if (oldest !== void 0) ownKeyCompileCache.delete(oldest);
				ownKeyCompileCache.set(message, compiled);
				ownKeySources[ownKeySourceIndex] = message;
				ownKeySourceIndex = (ownKeySourceIndex + 1) % MAX_OWN_KEY_CACHE_SIZE;
			}
		}
		return msg;
	} else {
		if (!isMessageAST(message)) {
			if (process.env.NODE_ENV !== "production") warn(`Cannot compile the message of '${context.key}' key, because the message compiler is not included in this build. Pre-compile the message. So translate function returns the message as is.`);
			return (() => message);
		}
		const cacheKey = message.cacheKey;
		if (cacheKey) {
			const cached = compileCache[cacheKey];
			if (cached) return cached;
			return compileCache[cacheKey] = markStaticMessage(format(message), message);
		} else return format(message);
	}
}
var devtools = null;
function setDevToolsHook(hook) {
	devtools = hook;
}
function initI18nDevTools(i18n, version, meta) {
	devtools && devtools.emit("i18n:init", {
		timestamp: Date.now(),
		i18n,
		version,
		meta
	});
}
var translateDevTools = /* #__PURE__*/ createDevToolsHook("function:translate");
function createDevToolsHook(hook) {
	return (payloads) => devtools && devtools.emit(hook, payloads);
}
var CoreErrorCodes = {
	INVALID_ARGUMENT: 17,
	INVALID_DATE_ARGUMENT: 18,
	INVALID_ISO_DATE_ARGUMENT: 19,
	NOT_SUPPORT_NON_STRING_MESSAGE: 20,
	NOT_SUPPORT_LOCALE_PROMISE_VALUE: 21,
	NOT_SUPPORT_LOCALE_ASYNC_FUNCTION: 22,
	NOT_SUPPORT_LOCALE_TYPE: 23
};
function createCoreError(code) {
	return createCompileError(code, null, process.env.NODE_ENV !== "production" ? { messages: errorMessages$1 } : void 0);
}
/** @internal */
var errorMessages$1 = {
	[CoreErrorCodes.INVALID_ARGUMENT]: "Invalid arguments",
	[CoreErrorCodes.INVALID_DATE_ARGUMENT]: "The date provided is an invalid Date object.Make sure your Date represents a valid date.",
	[CoreErrorCodes.INVALID_ISO_DATE_ARGUMENT]: "The argument provided is not a valid ISO date string",
	[CoreErrorCodes.NOT_SUPPORT_NON_STRING_MESSAGE]: "Not support non-string message",
	[CoreErrorCodes.NOT_SUPPORT_LOCALE_PROMISE_VALUE]: "cannot support promise value",
	[CoreErrorCodes.NOT_SUPPORT_LOCALE_ASYNC_FUNCTION]: "cannot support async function",
	[CoreErrorCodes.NOT_SUPPORT_LOCALE_TYPE]: "cannot support locale type"
};
/** @internal */
function getLocale(context, options) {
	return options.locale != null ? resolveLocale(options.locale) : resolveLocale(context.locale);
}
var resolvedLocales = /* @__PURE__ */ new WeakMap();
/** @internal */
function resolveLocale(locale) {
	if (isString(locale)) return locale;
	else if (isFunction(locale)) {
		const resolved = locale.resolvedOnce ? resolvedLocales.get(locale) : void 0;
		if (resolved != null) return resolved;
		else if (locale.constructor.name === "Function") {
			const resolve = locale();
			if (isPromise(resolve)) throw createCoreError(CoreErrorCodes.NOT_SUPPORT_LOCALE_PROMISE_VALUE);
			if (locale.resolvedOnce) resolvedLocales.set(locale, resolve);
			return resolve;
		} else throw createCoreError(CoreErrorCodes.NOT_SUPPORT_LOCALE_ASYNC_FUNCTION);
	} else throw createCoreError(CoreErrorCodes.NOT_SUPPORT_LOCALE_TYPE);
}
/**
* Fallback with simple implemenation
*
* @remarks
* A fallback locale function implemented with a simple fallback algorithm.
*
* Basically, the chain consists of `start` plus the specified fallback: for a string or array `fallbackLocale`, the value as specified in the props is used; for a map `fallbackLocale`, the map's **keys** are used and the `default` key is skipped since it is not a locale name.
*
* @param ctx - A context
* @param fallback - A {@link FallbackLocale | fallback locale}
* @param start - A starting {@link Locale | locale}
*
* @returns Fallback locales
*
* @VueI18nGeneral
*/
function fallbackWithSimple(ctx, fallback, start) {
	return [.../* @__PURE__ */ new Set([start, ...isArray(fallback) ? fallback : isObject(fallback) ? Object.keys(fallback).filter((locale) => locale !== "default") : isString(fallback) ? [fallback] : [start]])];
}
/**
* Fallback with locale chain
*
* @remarks
* A fallback locale function implemented with a fallback chain algorithm. It's used in VueI18n as default.
*
* Chains are cached per fallback identity. If you mutate an object or array fallback in place,
* pass a new object or array instead so that the chain is recomputed.
*
* @param ctx - A context
* @param fallback - A {@link FallbackLocale | fallback locale}
* @param start - A starting {@link Locale | locale}
*
* @returns Fallback locales
*
* @VueI18nSee [Fallbacking](../guide/essentials/fallback)
*
* @VueI18nGeneral
*/
function fallbackWithLocaleChain(ctx, fallback, start) {
	const startLocale = isString(start) ? start : DEFAULT_LOCALE;
	const context = ctx;
	let chains;
	if (isObject(fallback)) {
		if (!context.__localeChainObjectCache) context.__localeChainObjectCache = /* @__PURE__ */ new WeakMap();
		chains = context.__localeChainObjectCache.get(fallback);
		if (!chains) {
			chains = /* @__PURE__ */ new Map();
			context.__localeChainObjectCache.set(fallback, chains);
		}
	} else {
		if (!context.__localeChainCache) context.__localeChainCache = /* @__PURE__ */ new Map();
		chains = context.__localeChainCache.get(fallback);
		if (!chains) {
			chains = /* @__PURE__ */ new Map();
			context.__localeChainCache.set(fallback, chains);
		}
	}
	const cached = chains.get(startLocale);
	if (cached) return cached;
	const chain = [];
	let block = [start];
	while (isArray(block)) block = appendBlockToChain(chain, block, fallback);
	const defaults = isArray(fallback) || !isPlainObject(fallback) ? fallback : fallback["default"] ? fallback["default"] : null;
	block = isString(defaults) ? [defaults] : defaults;
	if (isArray(block)) appendBlockToChain(chain, block, false);
	chains.set(startLocale, chain);
	return chain;
}
function appendBlockToChain(chain, block, blocks) {
	let follow = true;
	for (let i = 0; i < block.length && isBoolean(follow); i++) if (isString(block[i])) follow = appendLocaleToChain(chain, block[i], blocks);
	return follow;
}
function appendLocaleToChain(chain, locale, blocks) {
	let follow;
	const tokens = locale.split("-");
	do {
		follow = appendItemToChain(chain, tokens.join("-"), blocks);
		tokens.splice(-1, 1);
	} while (tokens.length && follow === true);
	return follow;
}
function appendItemToChain(chain, target, blocks) {
	let follow = false;
	if (!chain.includes(target)) {
		follow = true;
		if (target) {
			follow = target[target.length - 1] !== "!";
			const locale = target.replace(/!/g, "");
			chain.push(locale);
			if ((isArray(blocks) || isPlainObject(blocks)) && blocks[locale]) follow = blocks[locale];
		}
	}
	return follow;
}
var AST_NODE_PROPS_KEY_SET = /* @__PURE__ */ new Set(AST_NODE_PROPS_KEYS);
var pathStateMachine = [];
pathStateMachine[0] = {
	["w"]: [0],
	["i"]: [3, 0],
	["["]: [4],
	["o"]: [7]
};
pathStateMachine[1] = {
	["w"]: [1],
	["."]: [2],
	["["]: [4],
	["o"]: [7]
};
pathStateMachine[2] = {
	["w"]: [2],
	["i"]: [3, 0],
	["0"]: [3, 0]
};
pathStateMachine[3] = {
	["i"]: [3, 0],
	["0"]: [3, 0],
	["w"]: [1, 1],
	["."]: [2, 1],
	["["]: [4, 1],
	["o"]: [7, 1]
};
pathStateMachine[4] = {
	["'"]: [5, 0],
	["\""]: [6, 0],
	["["]: [4, 2],
	["]"]: [1, 3],
	["o"]: 8,
	["l"]: [4, 0]
};
pathStateMachine[5] = {
	["'"]: [4, 0],
	["o"]: 8,
	["l"]: [5, 0]
};
pathStateMachine[6] = {
	["\""]: [4, 0],
	["o"]: 8,
	["l"]: [6, 0]
};
/**
* Check if an expression is a literal value.
*/
var literalValueRE = /^\s?(?:true|false|-?[\d.]+|'[^']*'|"[^"]*")\s?$/;
function isLiteral(exp) {
	return literalValueRE.test(exp);
}
/**
* Strip quotes from a string
*/
function stripQuotes(str) {
	const a = str.charCodeAt(0);
	return a === str.charCodeAt(str.length - 1) && (a === 34 || a === 39) ? str.slice(1, -1) : str;
}
/**
* Determine the type of a character in a keypath.
*/
function getPathCharType(ch) {
	if (ch === void 0 || ch === null) return "o";
	switch (ch.charCodeAt(0)) {
		case 91:
		case 93:
		case 46:
		case 34:
		case 39: return ch;
		case 95:
		case 36:
		case 45: return "i";
		case 9:
		case 10:
		case 13:
		case 160:
		case 65279:
		case 8232:
		case 8233: return "w";
	}
	return "i";
}
/**
* Format a subPath, return its plain form if it is
* a literal string or number. Otherwise prepend the
* dynamic indicator (*).
*/
function formatSubPath(path) {
	const trimmed = path.trim();
	if (path.charAt(0) === "0" && isNaN(parseInt(path))) return false;
	return isLiteral(trimmed) ? stripQuotes(trimmed) : "*" + trimmed;
}
/**
* Parse a string path into an array of segments
*/
function parse(path) {
	const keys = [];
	let index = -1;
	let mode = 0;
	let subPathDepth = 0;
	let c;
	let key;
	let newChar;
	let type;
	let transition;
	let action;
	let typeMap;
	let identStart = 0;
	const actions = [];
	actions[0] = () => {
		if (key === void 0) key = newChar;
		else key += newChar;
	};
	actions[1] = () => {
		if (key !== void 0) {
			keys.push(key);
			key = void 0;
		}
	};
	actions[2] = () => {
		actions[0]();
		subPathDepth++;
	};
	actions[3] = () => {
		if (subPathDepth > 0) {
			subPathDepth--;
			mode = 4;
			actions[0]();
		} else {
			subPathDepth = 0;
			if (key === void 0) return false;
			key = formatSubPath(key);
			if (key === false) return false;
			else actions[1]();
		}
	};
	function maybeUnescapeQuote() {
		const nextChar = path[index + 1];
		if (mode === 5 && nextChar === "'" || mode === 6 && nextChar === "\"") {
			index++;
			newChar = "\\" + nextChar;
			actions[0]();
			return true;
		}
	}
	while (mode !== null) {
		index++;
		c = path[index];
		if (c === "\\" && maybeUnescapeQuote()) continue;
		type = getPathCharType(c);
		typeMap = pathStateMachine[mode];
		transition = typeMap[type] || typeMap["l"] || 8;
		if (transition === 8) return;
		const lastMode = mode;
		mode = transition[0];
		if (mode === 3 && lastMode !== 3) identStart = index;
		if (transition[1] !== void 0) {
			action = actions[transition[1]];
			if (action) {
				newChar = c;
				if (action() === false) return;
				if (transition[1] === 1 && lastMode === 3) keys[keys.length - 1] = path.slice(identStart, index);
			}
		}
		if (mode === 7) return keys;
	}
}
var cache = /* @__PURE__ */ new Map();
var MAX_CACHE_SIZE = 1e4;
var MAX_CACHED_PATH_LENGTH = 1e3;
var cachedPaths = [];
var cachedPathIndex = 0;
/**
* key-value message resolver
*
* @remarks
* Resolves messages with the key-value structure. Note that messages with a hierarchical structure such as objects cannot be resolved
*
* @param obj - A target object to be resolved with path
* @param path - A {@link Path | path} to resolve the value of message
*
* @returns A resolved {@link PathValue | path value}
*
* @VueI18nGeneral
*/
function resolveWithKeyValue(obj, path) {
	return isObject(obj) ? getOwn(obj, path) : null;
}
/**
* message resolver
*
* @remarks
* Resolves messages. messages with a hierarchical structure such as objects can be resolved. This resolver is used in VueI18n as default.
*
* @param obj - A target object to be resolved with path
* @param path - A {@link Path | path} to resolve the value of message
*
* @returns A resolved {@link PathValue | path value}
*
* @VueI18nGeneral
*/
function resolveValue(obj, path) {
	if (!isObject(obj)) return null;
	let hit = cache.get(path);
	if (!hit) {
		const keys = parse(path);
		if (keys) {
			hit = {
				keys,
				ast: keys.some((key) => AST_NODE_PROPS_KEY_SET.has(key))
			};
			if (path.length <= MAX_CACHED_PATH_LENGTH) {
				const oldest = cachedPaths[cachedPathIndex];
				if (oldest !== void 0) cache.delete(oldest);
				cache.set(path, hit);
				cachedPaths[cachedPathIndex] = path;
				cachedPathIndex = (cachedPathIndex + 1) % MAX_CACHE_SIZE;
			}
		}
	}
	if (!hit) return null;
	const { keys, ast } = hit;
	const len = keys.length;
	let last = obj;
	let i = 0;
	while (i < len) {
		const key = keys[i];
		/**
		* NOTE:
		* if `key` is intlify message format AST node key and `last` is intlify message format AST, skip it.
		* because the AST node is not a key-value structure.
		*/
		if (ast && AST_NODE_PROPS_KEY_SET.has(key) && isMessageAST(last)) return null;
		if (!isObject(last)) return null;
		const val = getOwn(last, key);
		if (val === void 0) return null;
		if (isFunction(last)) return null;
		last = val;
		i++;
	}
	return last;
}
var CoreWarnCodes = {
	NOT_FOUND_KEY: 1,
	FALLBACK_TO_TRANSLATE: 2,
	CANNOT_FORMAT_NUMBER: 3,
	FALLBACK_TO_NUMBER_FORMAT: 4,
	CANNOT_FORMAT_DATE: 5,
	FALLBACK_TO_DATE_FORMAT: 6,
	EXPERIMENTAL_CUSTOM_MESSAGE_COMPILER: 7,
	INVALID_NUMBER_ARGUMENT: 8,
	INVALID_DATE_ARGUMENT: 9
};
/** @internal */
var warnMessages$1 = {
	[CoreWarnCodes.NOT_FOUND_KEY]: `Not found '{key}' key in '{locale}' locale {resource}.`,
	[CoreWarnCodes.FALLBACK_TO_TRANSLATE]: `Fall back to translate '{key}' key with '{target}' locale.`,
	[CoreWarnCodes.CANNOT_FORMAT_NUMBER]: `Cannot format a number value due to not supported Intl.NumberFormat.`,
	[CoreWarnCodes.FALLBACK_TO_NUMBER_FORMAT]: `Fall back to number format '{key}' key with '{target}' locale.`,
	[CoreWarnCodes.CANNOT_FORMAT_DATE]: `Cannot format a date value due to not supported Intl.DateTimeFormat.`,
	[CoreWarnCodes.FALLBACK_TO_DATE_FORMAT]: `Fall back to datetime format '{key}' key with '{target}' locale.`,
	[CoreWarnCodes.EXPERIMENTAL_CUSTOM_MESSAGE_COMPILER]: `This project is using Custom Message Compiler, which is an experimental feature. It may receive breaking changes or be removed in the future.`,
	[CoreWarnCodes.INVALID_NUMBER_ARGUMENT]: `Invalid argument for number formatting: expected a number but received '{value}'.`,
	[CoreWarnCodes.INVALID_DATE_ARGUMENT]: `Invalid argument for datetime formatting: expected a Date, number, or ISO string but received '{value}'.`
};
function getWarnMessage$1(code, ...args) {
	return format$1(warnMessages$1[code], ...args);
}
/**
* Intlify core-base version
* @internal
*/
var VERSION$1 = "11.4.27";
var DEFAULT_LOCALE = "en-US";
var capitalize = (str) => `${str.charAt(0).toLocaleUpperCase()}${str.substr(1)}`;
function getDefaultLinkedModifiers() {
	return {
		upper: (val, type) => {
			return type === "text" && isString(val) ? val.toUpperCase() : type === "vnode" && isObject(val) && "__v_isVNode" in val ? val.children.toUpperCase() : val;
		},
		lower: (val, type) => {
			return type === "text" && isString(val) ? val.toLowerCase() : type === "vnode" && isObject(val) && "__v_isVNode" in val ? val.children.toLowerCase() : val;
		},
		capitalize: (val, type) => {
			return type === "text" && isString(val) ? capitalize(val) : type === "vnode" && isObject(val) && "__v_isVNode" in val ? capitalize(val.children) : val;
		}
	};
}
var _compiler;
function registerMessageCompiler(compiler) {
	_compiler = compiler;
}
var _resolver;
/**
* Register the message resolver
*
* @param resolver - A {@link MessageResolver} function
*
* @VueI18nGeneral
*/
function registerMessageResolver(resolver) {
	_resolver = resolver;
}
var _fallbacker;
/**
* Register the locale fallbacker
*
* @param fallbacker - A {@link LocaleFallbacker} function
*
* @VueI18nGeneral
*/
function registerLocaleFallbacker(fallbacker) {
	_fallbacker = fallbacker;
}
var _additionalMeta = null;
var getAdditionalMeta = /* @__NO_SIDE_EFFECTS__ */ () => _additionalMeta;
var _fallbackContext = null;
var setFallbackContext = (context) => {
	_fallbackContext = context;
};
var getFallbackContext = () => _fallbackContext;
var _cid = 0;
function createCoreContext(options = {}) {
	const onWarn = isFunction(options.onWarn) ? options.onWarn : warn;
	const version = isString(options.version) ? options.version : VERSION$1;
	const locale = isString(options.locale) || isFunction(options.locale) ? options.locale : DEFAULT_LOCALE;
	const _locale = isFunction(locale) ? DEFAULT_LOCALE : locale;
	const fallbackLocale = isArray(options.fallbackLocale) || isPlainObject(options.fallbackLocale) || isString(options.fallbackLocale) || options.fallbackLocale === false ? options.fallbackLocale : _locale;
	const messages = isPlainObject(options.messages) ? options.messages : createResources(_locale);
	const datetimeFormats = isPlainObject(options.datetimeFormats) ? options.datetimeFormats : createResources(_locale);
	const numberFormats = isPlainObject(options.numberFormats) ? options.numberFormats : createResources(_locale);
	const modifiers = assign(create$2(), options.modifiers, getDefaultLinkedModifiers());
	const pluralRules = options.pluralRules || create$2();
	const missing = isFunction(options.missing) ? options.missing : null;
	const missingWarn = isBoolean(options.missingWarn) || isRegExp(options.missingWarn) ? options.missingWarn : true;
	const fallbackWarn = isBoolean(options.fallbackWarn) || isRegExp(options.fallbackWarn) ? options.fallbackWarn : true;
	const fallbackFormat = !!options.fallbackFormat;
	const unresolving = !!options.unresolving;
	const postTranslation = isFunction(options.postTranslation) ? options.postTranslation : null;
	const processor = isPlainObject(options.processor) ? options.processor : null;
	const warnHtmlMessage = isBoolean(options.warnHtmlMessage) ? options.warnHtmlMessage : true;
	const escapeParameter = !!options.escapeParameter;
	const messageCompiler = isFunction(options.messageCompiler) ? options.messageCompiler : _compiler;
	if (process.env.NODE_ENV !== "production" && isFunction(options.messageCompiler)) warnOnce(getWarnMessage$1(CoreWarnCodes.EXPERIMENTAL_CUSTOM_MESSAGE_COMPILER));
	const messageResolver = isFunction(options.messageResolver) ? options.messageResolver : _resolver || resolveWithKeyValue;
	const localeFallbacker = isFunction(options.localeFallbacker) ? options.localeFallbacker : _fallbacker || fallbackWithSimple;
	const fallbackContext = isObject(options.fallbackContext) ? options.fallbackContext : void 0;
	const internalOptions = options;
	const __datetimeFormatters = isObject(internalOptions.__datetimeFormatters) ? internalOptions.__datetimeFormatters : /* @__PURE__ */ new Map();
	const __numberFormatters = isObject(internalOptions.__numberFormatters) ? internalOptions.__numberFormatters : /* @__PURE__ */ new Map();
	const __meta = isObject(internalOptions.__meta) ? internalOptions.__meta : {};
	_cid++;
	const context = {
		version,
		cid: _cid,
		locale,
		fallbackLocale,
		messages,
		modifiers,
		pluralRules,
		missing,
		missingWarn,
		fallbackWarn,
		fallbackFormat,
		unresolving,
		postTranslation,
		processor,
		warnHtmlMessage,
		escapeParameter,
		messageCompiler,
		messageResolver,
		localeFallbacker,
		fallbackContext,
		onWarn,
		__meta
	};
	context.datetimeFormats = datetimeFormats;
	context.numberFormats = numberFormats;
	context.__datetimeFormatters = __datetimeFormatters;
	context.__numberFormatters = __numberFormatters;
	if (process.env.NODE_ENV !== "production") context.__v_emitter = internalOptions.__v_emitter != null ? internalOptions.__v_emitter : void 0;
	if (process.env.NODE_ENV !== "production" || __INTLIFY_PROD_DEVTOOLS__) initI18nDevTools(context, version, __meta);
	return context;
}
var createResources = (locale) => ({ [locale]: create$2() });
/** @internal */
function isTranslateFallbackWarn(fallback, key) {
	return fallback instanceof RegExp ? fallback.test(key) : fallback;
}
/** @internal */
function isTranslateMissingWarn(missing, key) {
	return missing instanceof RegExp ? missing.test(key) : missing;
}
/** @internal */
function handleMissing(context, key, locale, missingWarn, type) {
	const { missing, onWarn } = context;
	if (process.env.NODE_ENV !== "production") {
		const emitter = context.__v_emitter;
		if (emitter) emitter.emit("missing", {
			locale,
			key,
			type,
			groupId: toDevtoolsGroupId(type, key)
		});
	}
	if (missing !== null) {
		const ret = missing(context, locale, key, type);
		return isString(ret) ? ret : key;
	} else {
		if (process.env.NODE_ENV !== "production" && isTranslateMissingWarn(missingWarn, key)) onWarn(getWarnMessage$1(CoreWarnCodes.NOT_FOUND_KEY, {
			key,
			locale,
			resource: type === "datetime format" ? "datetime formats" : type === "number format" ? "number formats" : "messages"
		}));
		return key;
	}
}
function invalidateLocaleChainCache(ctx, fallback) {
	const context = ctx;
	if (isObject(fallback)) context.__localeChainObjectCache?.delete(fallback);
	else context.__localeChainCache?.delete(fallback);
}
/** @internal */
function updateFallbackLocale(ctx, locale, fallback) {
	invalidateLocaleChainCache(ctx, fallback);
	if (ctx.fallbackContext) invalidateLocaleChainCache(ctx.fallbackContext, fallback);
	ctx.localeFallbacker(ctx, fallback, locale);
}
/** @internal */
function isAlmostSameLocale(locale, compareLocale) {
	if (locale === compareLocale) return false;
	return locale.split("-")[0] === compareLocale.split("-")[0];
}
/** @internal */
function isImplicitFallback(targetLocale, locales) {
	const index = locales.indexOf(targetLocale);
	if (index === -1) return false;
	for (let i = index + 1; i < locales.length; i++) if (isAlmostSameLocale(targetLocale, locales[i])) return true;
	return false;
}
function resolveFormatLocale(context, key, locale, formats, missingWarn, fallbackWarn, type) {
	const { fallbackLocale, localeFallbacker, onWarn } = context;
	const locales = localeFallbacker(context, fallbackLocale, locale);
	let from = locale;
	for (let i = 0; i < locales.length; i++) {
		const targetLocale = locales[i];
		if (process.env.NODE_ENV !== "production" && locale !== targetLocale && isTranslateFallbackWarn(fallbackWarn, key)) onWarn(getWarnMessage$1(type === "datetime format" ? CoreWarnCodes.FALLBACK_TO_DATE_FORMAT : CoreWarnCodes.FALLBACK_TO_NUMBER_FORMAT, {
			key,
			target: targetLocale
		}));
		if (process.env.NODE_ENV !== "production" && locale !== targetLocale) {
			const emitter = context.__v_emitter;
			if (emitter) emitter.emit("fallback", {
				type,
				key,
				from,
				to: targetLocale,
				groupId: toDevtoolsGroupId(type, key)
			});
		}
		if (isPlainObject(getOwn(getOwn(formats, targetLocale) || {}, key)) && isString(targetLocale)) return targetLocale;
		handleMissing(context, key, targetLocale, missingWarn, type);
		from = targetLocale;
	}
	return null;
}
function getFormatterCacheKey(locale, key, overrides) {
	let id = `${locale}__${key}`;
	if (isPlainObject(overrides) && !isEmptyObject(overrides)) id = `${id}__${JSON.stringify(overrides)}`;
	return id;
}
function clearFormatCache(formatters, locale, format) {
	for (const key in format) {
		const prefix = `${locale}__${key}`;
		for (const id of formatters.keys()) if (id === prefix || id.startsWith(`${prefix}__`)) formatters.delete(id);
	}
}
function parseFormatArgs(args, options, initialOverrides, optionsKeys) {
	const [, arg2, arg3, arg4] = args;
	let overrides = initialOverrides;
	if (isString(arg2)) options.key = arg2;
	else if (isPlainObject(arg2)) Object.keys(arg2).forEach((key) => {
		if (optionsKeys.includes(key)) overrides[key] = arg2[key];
		else options[key] = arg2[key];
	});
	if (isString(arg3)) options.locale = arg3;
	else if (isPlainObject(arg3)) overrides = arg3;
	if (isPlainObject(arg4)) overrides = arg4;
	return overrides;
}
var intlDefined = typeof Intl !== "undefined";
var Availabilities = {
	dateTimeFormat: intlDefined && typeof Intl.DateTimeFormat !== "undefined",
	numberFormat: intlDefined && typeof Intl.NumberFormat !== "undefined"
};
function datetime(context, ...args) {
	const { datetimeFormats, unresolving, onWarn } = context;
	const { __datetimeFormatters } = context;
	if (process.env.NODE_ENV !== "production" && !Availabilities.dateTimeFormat) {
		onWarn(getWarnMessage$1(CoreWarnCodes.CANNOT_FORMAT_DATE));
		return "";
	}
	if (!isString(args[0]) && !isDate(args[0]) && !isNumber(args[0])) {
		if (process.env.NODE_ENV !== "production") onWarn(getWarnMessage$1(CoreWarnCodes.INVALID_DATE_ARGUMENT, { value: String(args[0]) }));
		return "";
	}
	const [key, value, options, overrides] = parseDateTimeArgs(...args);
	const missingWarn = isBoolean(options.missingWarn) ? options.missingWarn : context.missingWarn;
	const fallbackWarn = isBoolean(options.fallbackWarn) ? options.fallbackWarn : context.fallbackWarn;
	const part = !!options.part;
	const locale = getLocale(context, options);
	if (!isString(key) || key === "") {
		const formatter = new Intl.DateTimeFormat(locale.replace(/!/g, ""), overrides);
		return !part ? formatter.format(value) : formatter.formatToParts(value);
	}
	const targetLocale = resolveFormatLocale(context, key, locale, datetimeFormats, missingWarn, fallbackWarn, "datetime format");
	if (!isString(targetLocale)) return unresolving ? -1 : key;
	const format = datetimeFormats[targetLocale][key];
	const id = getFormatterCacheKey(targetLocale, key, overrides);
	let formatter = __datetimeFormatters.get(id);
	if (!formatter) {
		formatter = new Intl.DateTimeFormat(targetLocale, assign({}, format, overrides));
		__datetimeFormatters.set(id, formatter);
	}
	return !part ? formatter.format(value) : formatter.formatToParts(value);
}
/** @internal */
var DATETIME_FORMAT_OPTIONS_KEYS = [
	"localeMatcher",
	"weekday",
	"era",
	"year",
	"month",
	"day",
	"hour",
	"minute",
	"second",
	"timeZoneName",
	"formatMatcher",
	"hour12",
	"timeZone",
	"dateStyle",
	"timeStyle",
	"calendar",
	"dayPeriod",
	"numberingSystem",
	"hourCycle",
	"fractionalSecondDigits"
];
/** @internal */
function parseDateTimeArgs(...args) {
	const [arg1] = args;
	const options = create$2();
	const initialOverrides = create$2();
	let value;
	if (isString(arg1)) {
		const matches = arg1.match(/(\d{4}-\d{2}-\d{2})(T|\s)?(.*)/);
		if (!matches) throw createCoreError(CoreErrorCodes.INVALID_ISO_DATE_ARGUMENT);
		const dateTime = matches[3] ? matches[3].trim().startsWith("T") ? `${matches[1].trim()}${matches[3].trim()}` : `${matches[1].trim()}T${matches[3].trim()}` : matches[1].trim();
		value = new Date(dateTime);
		try {
			value.toISOString();
		} catch {
			throw createCoreError(CoreErrorCodes.INVALID_ISO_DATE_ARGUMENT);
		}
	} else if (isDate(arg1)) {
		if (isNaN(arg1.getTime())) throw createCoreError(CoreErrorCodes.INVALID_DATE_ARGUMENT);
		value = arg1;
	} else if (isNumber(arg1)) value = arg1;
	else throw createCoreError(CoreErrorCodes.INVALID_ARGUMENT);
	const overrides = parseFormatArgs(args, options, initialOverrides, DATETIME_FORMAT_OPTIONS_KEYS);
	return [
		options.key || "",
		value,
		options,
		overrides
	];
}
/** @internal */
function clearDateTimeFormat(ctx, locale, format) {
	clearFormatCache(ctx.__datetimeFormatters, locale, format);
}
function number(context, ...args) {
	const { numberFormats, unresolving, onWarn } = context;
	const { __numberFormatters } = context;
	if (process.env.NODE_ENV !== "production" && !Availabilities.numberFormat) {
		onWarn(getWarnMessage$1(CoreWarnCodes.CANNOT_FORMAT_NUMBER));
		return "";
	}
	if (!isNumber(args[0])) {
		if (process.env.NODE_ENV !== "production") onWarn(getWarnMessage$1(CoreWarnCodes.INVALID_NUMBER_ARGUMENT, { value: String(args[0]) }));
		return "";
	}
	const [key, value, options, overrides] = parseNumberArgs(...args);
	const missingWarn = isBoolean(options.missingWarn) ? options.missingWarn : context.missingWarn;
	const fallbackWarn = isBoolean(options.fallbackWarn) ? options.fallbackWarn : context.fallbackWarn;
	const part = !!options.part;
	const locale = getLocale(context, options);
	if (!isString(key) || key === "") {
		const formatter = new Intl.NumberFormat(locale.replace(/!/g, ""), overrides);
		return !part ? formatter.format(value) : formatter.formatToParts(value);
	}
	const targetLocale = resolveFormatLocale(context, key, locale, numberFormats, missingWarn, fallbackWarn, "number format");
	if (!isString(targetLocale)) return unresolving ? -1 : key;
	const format = numberFormats[targetLocale][key];
	const id = getFormatterCacheKey(targetLocale, key, overrides);
	let formatter = __numberFormatters.get(id);
	if (!formatter) {
		formatter = new Intl.NumberFormat(targetLocale, assign({}, format, overrides));
		__numberFormatters.set(id, formatter);
	}
	return !part ? formatter.format(value) : formatter.formatToParts(value);
}
/** @internal */
var NUMBER_FORMAT_OPTIONS_KEYS = [
	"localeMatcher",
	"style",
	"currency",
	"currencyDisplay",
	"currencySign",
	"useGrouping",
	"minimumIntegerDigits",
	"minimumFractionDigits",
	"maximumFractionDigits",
	"minimumSignificantDigits",
	"maximumSignificantDigits",
	"compactDisplay",
	"notation",
	"signDisplay",
	"unit",
	"unitDisplay",
	"roundingMode",
	"roundingPriority",
	"roundingIncrement",
	"trailingZeroDisplay"
];
/** @internal */
function parseNumberArgs(...args) {
	const [arg1] = args;
	const options = create$2();
	const initialOverrides = create$2();
	if (!isNumber(arg1)) throw createCoreError(CoreErrorCodes.INVALID_ARGUMENT);
	const value = arg1;
	const overrides = parseFormatArgs(args, options, initialOverrides, NUMBER_FORMAT_OPTIONS_KEYS);
	return [
		options.key || "",
		value,
		options,
		overrides
	];
}
/** @internal */
function clearNumberFormat(ctx, locale, format) {
	clearFormatCache(ctx.__numberFormatters, locale, format);
}
var DEFAULT_MODIFIER = (str) => str;
var DEFAULT_MESSAGE = (ctx) => "";
var DEFAULT_MESSAGE_DATA_TYPE = "text";
var DEFAULT_NORMALIZE = (values) => values.length === 0 ? "" : join(values);
var DEFAULT_INTERPOLATE = toDisplayString;
function pluralDefault(choice, choicesLength) {
	choice = Math.abs(choice);
	if (choicesLength === 2) return choice === 1 ? 0 : 1;
	return Math.min(choice, 2);
}
function getPluralIndex(options) {
	const index = isNumber(options.pluralIndex) ? options.pluralIndex : -1;
	return isNumber(options.named?.count) ? options.named.count : isNumber(options.named?.n) ? options.named.n : index;
}
function escapeOwnValues(named) {
	const escaped = create$2();
	for (const key of Object.keys(named)) {
		const value = named[key];
		escaped[key] = isString(value) ? escapeHtml(value) : value;
	}
	return escaped;
}
function createMessageContext(options = {}) {
	const locale = options.locale;
	const pluralIndex = getPluralIndex(options);
	const pluralRule = isString(locale) && options.pluralRules && isFunction(getOwn(options.pluralRules, locale)) ? options.pluralRules[locale] : pluralDefault;
	const orgPluralRule = pluralRule === pluralDefault ? void 0 : pluralDefault;
	const plural = (messages) => messages[pluralRule(pluralIndex, messages.length, orgPluralRule)];
	const _list = options.list || [];
	const list = (index) => _list[index];
	const _named = options.named || create$2();
	const hasPluralIndex = isNumber(options.pluralIndex);
	const _escaped = options.escapeNamed ? escapeOwnValues(_named) : null;
	const named = (key) => {
		let value;
		if (_escaped && key in _escaped) value = _escaped[key];
		else {
			value = isObjectPrototypeKey(key) ? getOwn(_named, key) : _named[key];
			if (_escaped && isString(value)) value = escapeHtml(value);
		}
		return hasPluralIndex && !value && (key === "count" || key === "n") ? options.pluralIndex : value;
	};
	function message(key, useLinked) {
		const msg = isFunction(options.messages) ? options.messages(key, !!useLinked) : isObject(options.messages) ? options.messages[key] : false;
		return !msg ? options.parent ? options.parent.message(key) : DEFAULT_MESSAGE : msg;
	}
	const _modifier = (name) => options.modifiers ? getOwn(options.modifiers, name) : DEFAULT_MODIFIER;
	const normalize = isFunction(options.processor?.normalize) ? options.processor.normalize : DEFAULT_NORMALIZE;
	const interpolate = isFunction(options.processor?.interpolate) ? options.processor.interpolate : DEFAULT_INTERPOLATE;
	const type = isString(options.processor?.type) ? options.processor.type : DEFAULT_MESSAGE_DATA_TYPE;
	const linked = (key, ...args) => {
		const [arg1, arg2] = args;
		let type = "text";
		let modifier = "";
		if (args.length === 1) {
			if (isObject(arg1)) {
				modifier = arg1.modifier || modifier;
				type = arg1.type || type;
			} else if (isString(arg1)) modifier = arg1 || modifier;
		} else if (args.length === 2) {
			if (isString(arg1)) modifier = arg1 || modifier;
			if (isString(arg2)) type = arg2 || type;
		}
		const ret = message(key, true)(ctx);
		const resolved = ret === "" || ret === void 0 ? key : ret;
		const msg = type === "vnode" && isArray(resolved) && modifier ? resolved[0] : resolved;
		if (!modifier) return msg;
		const modify = _modifier(modifier);
		if (isFunction(modify)) return modify(msg, type);
		if (process.env.NODE_ENV !== "production") warnOnce(`Not found '${modifier}' modifier for the linked message of '${key}' key. Use a built-in modifier, or set a custom modifier with 'modifiers' option. So the linked message is used as is.`);
		return msg;
	};
	const ctx = {
		["list"]: list,
		["named"]: named,
		["plural"]: plural,
		["linked"]: linked,
		["message"]: message,
		["type"]: type,
		["interpolate"]: interpolate,
		["normalize"]: normalize,
		["values"]: assign(create$2(), _list, _escaped || _named, hasPluralIndex ? {
			count: named("count"),
			n: named("n")
		} : {})
	};
	return ctx;
}
var NOOP_MESSAGE_FUNCTION = () => "";
var EMPTY_OPTIONS = Object.freeze(create$2());
var isMessageFunction = (val) => isFunction(val);
/** @internal */
var isMessageFormat = (val) => isString(val) || isMessageAST(val) || isMessageFunction(val);
function translate(context, ...args) {
	const { fallbackFormat, postTranslation, unresolving, messageCompiler, fallbackLocale, messages } = context;
	const [key, options] = parseTranslateArgs(...args);
	const missingWarn = isBoolean(options.missingWarn) ? options.missingWarn : context.missingWarn;
	const fallbackWarn = isBoolean(options.fallbackWarn) ? options.fallbackWarn : context.fallbackWarn;
	const escapeParameter = isBoolean(options.escapeParameter) ? options.escapeParameter : context.escapeParameter;
	const resolvedMessage = !!options.resolvedMessage;
	const defaultMsgOrKey = isString(options.default) ? options.default : (isBoolean(options.default) ? options.default : fallbackFormat) ? !messageCompiler ? () => key : key : null;
	const enableDefaultMsg = defaultMsgOrKey != null && (isString(defaultMsgOrKey) || isFunction(defaultMsgOrKey));
	const locale = getLocale(context, options);
	escapeParameter && escapeParams(options);
	let [formatScope, targetLocale, message] = !resolvedMessage ? resolveMessageFormat(context, key, locale, fallbackLocale, fallbackWarn, missingWarn) : [
		key,
		locale,
		getOwn(messages, locale) || create$2()
	];
	let format = formatScope;
	let cacheBaseKey = key;
	if (!resolvedMessage && !isMessageFormat(format)) {
		if (enableDefaultMsg) {
			format = defaultMsgOrKey;
			cacheBaseKey = format;
		}
	}
	if (!resolvedMessage && (!isMessageFormat(format) || !isString(targetLocale))) return unresolving ? -1 : key;
	if (process.env.NODE_ENV !== "production" && isString(format) && context.messageCompiler == null) warn("The message format compilation is not supported in this build. Because message compiler isn't included. You need to pre-compilation all message format. So translate function returns the message as is.");
	let occurred = false;
	const onError = () => {
		occurred = true;
	};
	const msg = !isMessageFunction(format) ? compileMessageFormat(context, key, targetLocale, format, cacheBaseKey, onError) : format;
	if (occurred) return format;
	const staticMessage = context.processor == null ? msg[StaticMessageSymbol] : void 0;
	const messaged = evaluateMessage(context, msg, staticMessage === void 0 ? createMessageContext(getMessageContextOptions(context, targetLocale, message, options, escapeParameter)) : void 0, staticMessage);
	let ret = postTranslation ? postTranslation(messaged, key) : messaged;
	if (escapeParameter && isString(ret)) ret = sanitizeTranslatedHtml(ret);
	if (process.env.NODE_ENV !== "production" || __INTLIFY_PROD_DEVTOOLS__) {
		const payloads = {
			timestamp: Date.now(),
			key: isString(key) ? key : isMessageFunction(format) ? format.key : "",
			locale: targetLocale || (isMessageFunction(format) ? format.locale : ""),
			format: isString(format) ? format : isMessageFunction(format) ? format.source : "",
			message: ret
		};
		payloads.meta = assign({}, context.__meta, /* @__PURE__ */ getAdditionalMeta() || {});
		translateDevTools(payloads);
	}
	return ret;
}
function escapeParams(options) {
	if (isArray(options.list)) options.list = options.list.map((item) => isString(item) ? escapeHtml(item) : item);
}
function interpolateEscaped(value) {
	return isString(value) ? value : escapeHtml(toDisplayString(value));
}
function resolveProcessor(processor, escapeParameter) {
	if (!escapeParameter || isFunction(processor?.interpolate)) return processor;
	return assign({}, processor, { interpolate: interpolateEscaped });
}
function resolveMessageFormat(context, key, locale, fallbackLocale, fallbackWarn, missingWarn) {
	const { messages, onWarn, messageResolver: resolveValue, localeFallbacker } = context;
	const locales = localeFallbacker(context, fallbackLocale, locale);
	let message = create$2();
	let targetLocale;
	let format = null;
	let from = locale;
	let to = null;
	const type = "translate";
	for (let i = 0; i < locales.length; i++) {
		targetLocale = to = locales[i];
		if (process.env.NODE_ENV !== "production" && locale !== targetLocale && !isAlmostSameLocale(locale, targetLocale) && isTranslateFallbackWarn(fallbackWarn, key)) onWarn(getWarnMessage$1(CoreWarnCodes.FALLBACK_TO_TRANSLATE, {
			key,
			target: targetLocale
		}));
		const emitter = process.env.NODE_ENV !== "production" ? context.__v_emitter : void 0;
		if (process.env.NODE_ENV !== "production" && locale !== targetLocale) {
			if (emitter) emitter.emit("fallback", {
				type,
				key,
				from,
				to,
				groupId: toDevtoolsGroupId(type, key)
			});
		}
		message = getOwn(messages, targetLocale) || create$2();
		let start = null;
		let startTag;
		let endTag;
		if (process.env.NODE_ENV !== "production" && inBrowser && emitter) {
			start = window.performance.now();
			startTag = "intlify-message-resolve-start";
			endTag = "intlify-message-resolve-end";
			mark && mark(startTag);
		}
		if ((format = resolveValue(message, key)) === null) format = getOwn(message, key);
		if (process.env.NODE_ENV !== "production" && inBrowser && emitter) {
			const end = window.performance.now();
			if (emitter && start && format) emitter.emit("message-resolve", {
				type: "message-resolve",
				key,
				message: format,
				time: end - start,
				groupId: toDevtoolsGroupId(type, key)
			});
			if (startTag && endTag && mark && measure) {
				mark(endTag);
				measure("intlify message resolve", startTag, endTag);
			}
		}
		if (isMessageFormat(format)) break;
		if (!isImplicitFallback(targetLocale, locales)) {
			const missingRet = handleMissing(context, key, targetLocale, missingWarn, type);
			if (missingRet !== key) format = missingRet;
		}
		from = to;
	}
	return [
		format,
		targetLocale,
		message
	];
}
function compileMessageFormat(context, key, targetLocale, format, cacheBaseKey, onError) {
	const { messageCompiler, warnHtmlMessage } = context;
	if (isMessageFunction(format)) {
		const msg = format;
		msg.locale = msg.locale || targetLocale;
		msg.key = msg.key || key;
		return msg;
	}
	if (messageCompiler == null) {
		const msg = (() => format);
		msg.locale = targetLocale;
		msg.key = key;
		return msg;
	}
	const emitter = process.env.NODE_ENV !== "production" ? context.__v_emitter : void 0;
	let start = null;
	let startTag;
	let endTag;
	if (process.env.NODE_ENV !== "production" && inBrowser && emitter) {
		start = window.performance.now();
		startTag = "intlify-message-compilation-start";
		endTag = "intlify-message-compilation-end";
		mark && mark(startTag);
	}
	const msg = messageCompiler(format, getCompileContext(context, targetLocale, cacheBaseKey, format, warnHtmlMessage, onError));
	if (process.env.NODE_ENV !== "production" && inBrowser && emitter) {
		const end = window.performance.now();
		if (emitter && start) emitter.emit("message-compilation", {
			type: "message-compilation",
			message: format,
			time: end - start,
			groupId: toDevtoolsGroupId("translate", key)
		});
		if (startTag && endTag && mark && measure) {
			mark(endTag);
			measure("intlify message compilation", startTag, endTag);
		}
	}
	msg.locale = targetLocale;
	msg.key = key;
	msg.source = format;
	return msg;
}
function evaluateMessage(context, msg, msgCtx, staticMessage) {
	const emitter = process.env.NODE_ENV !== "production" ? context.__v_emitter : void 0;
	let start = null;
	let startTag;
	let endTag;
	if (process.env.NODE_ENV !== "production" && inBrowser && emitter) {
		start = window.performance.now();
		startTag = "intlify-message-evaluation-start";
		endTag = "intlify-message-evaluation-end";
		mark && mark(startTag);
	}
	const messaged = msgCtx ? msg(msgCtx) : staticMessage;
	if (process.env.NODE_ENV !== "production" && inBrowser && emitter) {
		const end = window.performance.now();
		if (emitter && start) emitter.emit("message-evaluation", {
			type: "message-evaluation",
			value: messaged,
			time: end - start,
			groupId: toDevtoolsGroupId("translate", msg.key)
		});
		if (startTag && endTag && mark && measure) {
			mark(endTag);
			measure("intlify message evaluation", startTag, endTag);
		}
	}
	return messaged;
}
function isLiteralObject(value) {
	const proto = Object.getPrototypeOf(value);
	return proto === Object.prototype || proto === null;
}
/** @internal */
function parseTranslateArgs(...args) {
	const [arg1, arg2, arg3] = args;
	if (!isString(arg1) && !isNumber(arg1) && !isMessageFunction(arg1) && !isMessageAST(arg1)) throw createCoreError(CoreErrorCodes.INVALID_ARGUMENT);
	const key = isNumber(arg1) ? String(arg1) : isMessageFunction(arg1) ? arg1 : arg1;
	if (arg2 === void 0 && arg3 === void 0) return [key, EMPTY_OPTIONS];
	const options = create$2();
	if (isNumber(arg2)) options.plural = arg2;
	else if (isString(arg2)) options.default = arg2;
	else if (isPlainObject(arg2) && !(isEmptyObject(arg2) && isLiteralObject(arg2))) options.named = arg2;
	else if (isArray(arg2)) options.list = arg2;
	if (isNumber(arg3)) options.plural = arg3;
	else if (isString(arg3)) options.default = arg3;
	else if (isPlainObject(arg3)) assign(options, arg3);
	return [key, options];
}
function getCompileContext(context, locale, key, source, warnHtmlMessage, onError) {
	return {
		locale,
		key,
		warnHtmlMessage,
		onError: (err) => {
			onError && onError(err);
			if (process.env.NODE_ENV !== "production") {
				const _source = getSourceForCodeFrame(source);
				const codeFrame = err.location && _source && generateCodeFrame(_source, err.location.start.offset, err.location.end.offset);
				const emitter = context.__v_emitter;
				if (emitter && _source) emitter.emit("compile-error", {
					message: _source,
					error: err.message,
					start: err.location && err.location.start.offset,
					end: err.location && err.location.end.offset,
					groupId: toDevtoolsGroupId("translate", key)
				});
				const message = `Message compilation error: ${err.message}`;
				throw new SyntaxError(codeFrame ? `${message}\n${codeFrame}` : message);
			}
			throw err;
		},
		onCacheKey: (source) => generateFormatCacheKey(locale, key, source)
	};
}
function getSourceForCodeFrame(source) {
	if (isString(source)) return source;
	else if (source.loc && source.loc.source) return source.loc.source;
}
function findMessageFormat(context, key, locale, fallbackLocale, resolved) {
	const { messages, messageResolver: resolveValue, localeFallbacker } = context;
	const locales = localeFallbacker(context, fallbackLocale, locale);
	for (let i = 0; i < locales.length; i++) {
		const message = getOwn(messages, locales[i]);
		if (message == null) continue;
		let format = message === resolved ? null : resolveValue(message, key);
		if (format === null) format = getOwn(message, key);
		if (isMessageFormat(format)) return format;
	}
	return null;
}
function getMessageContextOptions(context, locale, message, options, escapeParameter) {
	const { modifiers, pluralRules, messageResolver: resolveValue, fallbackLocale, fallbackContext } = context;
	const fallbackWarn = isBoolean(options.fallbackWarn) ? options.fallbackWarn : context.fallbackWarn;
	const missingWarn = isBoolean(options.missingWarn) ? options.missingWarn : context.missingWarn;
	const resolveMessage = (key, useLinked) => {
		let val = resolveValue(message, key);
		if (val == null && useLinked && fallbackContext && findMessageFormat(context, key, locale, fallbackLocale, message) != null) val = resolveMessageFormat(context, key, locale, fallbackLocale, fallbackWarn, missingWarn)[0];
		if (val == null && (fallbackContext || useLinked)) {
			const [format, , message] = resolveMessageFormat(fallbackContext || context, key, locale, fallbackLocale, fallbackWarn, missingWarn);
			val = format ?? resolveValue(message, key);
		}
		if (isString(val) || isMessageAST(val)) {
			let occurred = false;
			const onError = () => {
				occurred = true;
			};
			const msg = compileMessageFormat(context, key, locale, val, key, onError);
			return !occurred ? msg : NOOP_MESSAGE_FUNCTION;
		} else if (isMessageFunction(val)) return val;
		else return NOOP_MESSAGE_FUNCTION;
	};
	const ctxOptions = {
		locale,
		modifiers,
		pluralRules,
		messages: resolveMessage
	};
	const processor = resolveProcessor(context.processor, escapeParameter);
	if (processor) ctxOptions.processor = processor;
	if (options.list) ctxOptions.list = options.list;
	if (options.named) {
		ctxOptions.named = options.named;
		if (escapeParameter) ctxOptions.escapeNamed = true;
	}
	if (isNumber(options.plural)) ctxOptions.pluralIndex = options.plural;
	return ctxOptions;
}
initFeatureFlags$1();
// node_modules/.pnpm/vue-i18n@11.4.27_vue@3.5.47_typescript@5.9.3_/node_modules/vue-i18n/dist/vue-i18n.node.mjs
/*!
* vue-i18n v11.4.27
* (c) 2026 kazuya kawaguchi
* Released under the MIT License.
*/
/**
* Vue I18n Version
*
* @remarks
* Semver format. Same format as the package.json `version` field.
*
* @VueI18nGeneral
*/
var VERSION = "11.4.27";
/**
* This is only called in esm-bundler builds.
* istanbul-ignore-next
*/
function initFeatureFlags() {
	if (typeof __VUE_I18N_FULL_INSTALL__ !== "boolean") getGlobalThis().__VUE_I18N_FULL_INSTALL__ = true;
	if (typeof __VUE_I18N_LEGACY_API__ !== "boolean") getGlobalThis().__VUE_I18N_LEGACY_API__ = true;
	if (typeof __INTLIFY_DROP_MESSAGE_COMPILER__ !== "boolean") getGlobalThis().__INTLIFY_DROP_MESSAGE_COMPILER__ = false;
	if (typeof __INTLIFY_PROD_DEVTOOLS__ !== "boolean") getGlobalThis().__INTLIFY_PROD_DEVTOOLS__ = false;
}
var I18nErrorCodes = {
	UNEXPECTED_RETURN_TYPE: 24,
	INVALID_ARGUMENT: 25,
	MUST_BE_CALL_SETUP_TOP: 26,
	NOT_INSTALLED: 27,
	REQUIRED_VALUE: 28,
	INVALID_VALUE: 29,
	CANNOT_SETUP_VUE_DEVTOOLS_PLUGIN: 30,
	NOT_INSTALLED_WITH_PROVIDE: 31,
	UNEXPECTED_ERROR: 32,
	NOT_COMPATIBLE_LEGACY_VUE_I18N: 33,
	NOT_AVAILABLE_COMPOSITION_IN_LEGACY: 34
};
function createI18nError(code, ...args) {
	return createCompileError(code, null, process.env.NODE_ENV !== "production" ? {
		messages: errorMessages,
		args
	} : void 0);
}
var errorMessages = {
	[I18nErrorCodes.UNEXPECTED_RETURN_TYPE]: "Unexpected return type in composer",
	[I18nErrorCodes.INVALID_ARGUMENT]: "Invalid argument",
	[I18nErrorCodes.MUST_BE_CALL_SETUP_TOP]: "Must be called at the top of a `setup` function",
	[I18nErrorCodes.NOT_INSTALLED]: "Need to install with `app.use` function",
	[I18nErrorCodes.UNEXPECTED_ERROR]: "Unexpected error",
	[I18nErrorCodes.REQUIRED_VALUE]: `Required in value: {0}`,
	[I18nErrorCodes.INVALID_VALUE]: `Invalid value`,
	[I18nErrorCodes.CANNOT_SETUP_VUE_DEVTOOLS_PLUGIN]: `Cannot setup vue-devtools plugin`,
	[I18nErrorCodes.NOT_INSTALLED_WITH_PROVIDE]: "Need to install with `provide` function",
	[I18nErrorCodes.NOT_COMPATIBLE_LEGACY_VUE_I18N]: "Not compatible legacy VueI18n.",
	[I18nErrorCodes.NOT_AVAILABLE_COMPOSITION_IN_LEGACY]: "Not available Compostion API in Legacy API mode. Please make sure that the legacy API mode is working properly"
};
var TranslateVNodeSymbol = /* #__PURE__*/ makeSymbol("__translateVNode");
var DatetimePartsSymbol = /* #__PURE__*/ makeSymbol("__datetimeParts");
var NumberPartsSymbol = /* #__PURE__*/ makeSymbol("__numberParts");
var EnableEmitter = /* #__PURE__*/ makeSymbol("__enableEmitter");
var DisableEmitter = /* #__PURE__*/ makeSymbol("__disableEmitter");
var SetPluralRulesSymbol = makeSymbol("__setPluralRules");
makeSymbol("__intlifyMeta");
var InejctWithOptionSymbol = /* #__PURE__*/ makeSymbol("__injectWithOption");
var DisposeSymbol = /* #__PURE__*/ makeSymbol("__dispose");
var I18nWarnCodes = {
	FALLBACK_TO_ROOT: 10,
	NOT_FOUND_PARENT_SCOPE: 11,
	IGNORE_OBJ_FLATTEN: 12,
	/**
	* @deprecated will be removed at vue-i18n v12
	*/
	DEPRECATE_LEGACY_MODE: 13,
	/**
	* @deprecated will be removed at vue-i18n v12
	*/
	DEPRECATE_TRANSLATE_CUSTOME_DIRECTIVE: 14,
	DUPLICATE_USE_I18N_CALLING: 15,
	IGNORE_UNSAFE_LOCALE: 16
};
var warnMessages = {
	[I18nWarnCodes.FALLBACK_TO_ROOT]: `Fall back to {type} '{key}' with root locale.`,
	[I18nWarnCodes.NOT_FOUND_PARENT_SCOPE]: `Not found parent scope. use the global scope.`,
	[I18nWarnCodes.IGNORE_OBJ_FLATTEN]: `Ignore object flatten: '{key}' key has an string value`,
	/**
	* @deprecated will be removed at vue-i18n v12
	*/
	[I18nWarnCodes.DEPRECATE_LEGACY_MODE]: `Legacy API mode has been deprecated in v11. Use Composition API mode instead.\nAbout how to use the Composition API mode, see https://vue-i18n.intlify.dev/guide/advanced/composition.html`,
	/**
	* @deprecated will be removed at vue-i18n v12
	*/
	[I18nWarnCodes.DEPRECATE_TRANSLATE_CUSTOME_DIRECTIVE]: `'v-t' has been deprecated in v11. Use translate APIs ('t' or '$t') instead.`,
	[I18nWarnCodes.DUPLICATE_USE_I18N_CALLING]: "Duplicate `useI18n` calling by local scope. Please don't call it on local scope, due to it does not work properly in component.",
	[I18nWarnCodes.IGNORE_UNSAFE_LOCALE]: `Ignore '{locale}' locale: it is a property name of Object.prototype`
};
function getWarnMessage(code, ...args) {
	return format$1(warnMessages[code], ...args);
}
var mirroredCurrentInstance = null;
{
	const setters = getGlobalThis().__VUE_INSTANCE_SETTERS__;
	if (isArray(setters)) setters.push((instance) => {
		mirroredCurrentInstance = instance;
	});
}
/**
* Whether `locale` can't be a key of the locale messages and formats.
* A property name of `Object.prototype`, such as `__proto__` or `constructor`,
* would read or replace a built-in object, so it is ignored with a warning.
*/
function isUnsafeLocale(locale) {
	if (isObjectPrototypeKey(locale)) {
		process.env.NODE_ENV !== "production" && warn(getWarnMessage(I18nWarnCodes.IGNORE_UNSAFE_LOCALE, { locale }));
		return true;
	}
	return false;
}
/**
* Transform flat json in obj to normal json in obj
*/
function handleFlatJson(obj) {
	if (!isObject(obj)) return obj;
	if (isMessageAST(obj)) return obj;
	for (const key in obj) {
		if (!hasOwn(obj, key)) continue;
		if (!key.includes(".")) {
			if (isObject(obj[key])) handleFlatJson(obj[key]);
		} else {
			const subKeys = key.split(".");
			const lastIndex = subKeys.length - 1;
			let currentObj = obj;
			let hasStringValue = false;
			for (let i = 0; i < lastIndex; i++) {
				if (subKeys[i] === "__proto__") throw new Error(`unsafe key: ${subKeys[i]}`);
				if (!(subKeys[i] in currentObj)) currentObj[subKeys[i]] = create$2();
				if (!isObject(currentObj[subKeys[i]])) {
					process.env.NODE_ENV !== "production" && warn(getWarnMessage(I18nWarnCodes.IGNORE_OBJ_FLATTEN, { key: subKeys[i] }));
					hasStringValue = true;
					break;
				}
				if (isMessageAST(currentObj[subKeys[i]]) && AST_NODE_PROPS_KEYS.includes(subKeys[i + 1])) {
					hasStringValue = true;
					break;
				}
				currentObj = currentObj[subKeys[i]];
			}
			if (!hasStringValue) {
				currentObj[subKeys[lastIndex]] = obj[key];
				delete obj[key];
			}
			const target = currentObj[subKeys[lastIndex]];
			if (isObject(target)) handleFlatJson(target);
		}
	}
	return obj;
}
function getLocaleMessages(locale, options) {
	const { messages, __i18n, messageResolver, flatJson } = options;
	const ret = isPlainObject(messages) ? messages : isArray(__i18n) ? create$2() : { [locale]: create$2() };
	if (isArray(__i18n)) __i18n.forEach((custom) => {
		if ("locale" in custom && "resource" in custom) {
			const { locale, resource } = custom;
			if (locale) {
				if (isUnsafeLocale(locale)) return;
				ret[locale] = getOwn(ret, locale) || create$2();
				deepCopy(resource, ret[locale]);
			} else deepCopy(resource, ret);
		} else isString(custom) && deepCopy(JSON.parse(custom), ret);
	});
	if (messageResolver == null && flatJson) {
		for (const key in ret) if (hasOwn(ret, key)) handleFlatJson(ret[key]);
	}
	return ret;
}
function getComponentOptions(instance) {
	return instance.type;
}
function adjustI18nResources(gl, options, componentOptions) {
	let messages = isObject(options.messages) ? options.messages : create$2();
	if ("__i18nGlobal" in componentOptions) messages = getLocaleMessages(gl.locale.value, {
		messages,
		__i18n: componentOptions.__i18nGlobal
	});
	const locales = Object.keys(messages);
	if (locales.length) locales.forEach((locale) => {
		gl.mergeLocaleMessage(locale, messages[locale]);
	});
	if (isObject(options.datetimeFormats)) {
		const locales = Object.keys(options.datetimeFormats);
		if (locales.length) locales.forEach((locale) => {
			gl.mergeDateTimeFormat(locale, options.datetimeFormats[locale]);
		});
	}
	if (isObject(options.numberFormats)) {
		const locales = Object.keys(options.numberFormats);
		if (locales.length) locales.forEach((locale) => {
			gl.mergeNumberFormat(locale, options.numberFormats[locale]);
		});
	}
}
function createTextNode(key) {
	return createVNode(Text, null, key, 0);
}
function getCurrentInstance() {
	return mirroredCurrentInstance ?? getCurrentInstance$1();
}
/**
* Get the effect scope of a component instance.
*
* Every component instance has one, but it is not in the published types of Vue.
*/
function getInstanceScope(instance) {
	return instance.scope;
}
/**
* Run `fn` when the effect scope of a component instance stops.
*
* Vue stops this scope when it unmounts the component, and also when
* `<Suspense>` discards a pending branch. In the second case, Vue drops the
* post-render jobs of the branch, so `onUnmounted` hooks never run.
*
* If the scope has already stopped, `fn` runs right away. This happens when
* `<Suspense>` discards a component while its async `setup()` is waiting,
* and the `setup()` continues after the `await`.
*/
function onInstanceScopeDispose(instance, fn) {
	const scope = getInstanceScope(instance);
	if (scope.active) scope.run(() => onScopeDispose(fn));
	else fn();
}
var NOOP_RETURN_ARRAY = () => [];
var NOOP_RETURN_FALSE = () => false;
var composerID = 0;
function defineCoreMissingHandler(missing) {
	return ((ctx, locale, key, type) => {
		return missing(locale, key, getCurrentInstance() || void 0, type);
	});
}
/**
* Create composer interface factory
*
* @internal
*/
function createComposer(options = {}) {
	const { __root, __injectWithOption } = options;
	const _isGlobal = __root === void 0;
	const flatJson = options.flatJson;
	const _ref = inBrowser ? ref : shallowRef;
	let _inheritLocale = isBoolean(options.inheritLocale) ? options.inheritLocale : true;
	const _locale = _ref(__root && _inheritLocale ? __root.locale.value : isString(options.locale) ? options.locale : DEFAULT_LOCALE);
	const _fallbackLocale = _ref(__root && _inheritLocale ? __root.fallbackLocale.value : isString(options.fallbackLocale) || isArray(options.fallbackLocale) || isPlainObject(options.fallbackLocale) || options.fallbackLocale === false ? options.fallbackLocale : _locale.value);
	const _messages = _ref(getLocaleMessages(_locale.value, options));
	const _datetimeFormats = _ref(isPlainObject(options.datetimeFormats) ? options.datetimeFormats : { [_locale.value]: {} });
	const _numberFormats = _ref(isPlainObject(options.numberFormats) ? options.numberFormats : { [_locale.value]: {} });
	let _missingWarn = __root ? __root.missingWarn : isBoolean(options.missingWarn) || isRegExp(options.missingWarn) ? options.missingWarn : true;
	let _fallbackWarn = __root ? __root.fallbackWarn : isBoolean(options.fallbackWarn) || isRegExp(options.fallbackWarn) ? options.fallbackWarn : true;
	let _fallbackRoot = __root ? __root.fallbackRoot : isBoolean(options.fallbackRoot) ? options.fallbackRoot : true;
	let _fallbackFormat = !!options.fallbackFormat;
	let _missing = isFunction(options.missing) ? options.missing : null;
	let _runtimeMissing = isFunction(options.missing) ? defineCoreMissingHandler(options.missing) : null;
	let _postTranslation = isFunction(options.postTranslation) ? options.postTranslation : null;
	let _warnHtmlMessage = __root ? __root.warnHtmlMessage : isBoolean(options.warnHtmlMessage) ? options.warnHtmlMessage : true;
	let _escapeParameter = !!options.escapeParameter;
	const _modifiers = __root ? __root.modifiers : isPlainObject(options.modifiers) ? options.modifiers : {};
	let _pluralRules = options.pluralRules || __root && __root.pluralRules;
	let _context;
	const getCoreContext = () => {
		_isGlobal && setFallbackContext(null);
		const ctxOptions = {
			version: VERSION,
			locale: _locale.value,
			fallbackLocale: _fallbackLocale.value,
			messages: _messages.value,
			modifiers: _modifiers,
			pluralRules: _pluralRules,
			missing: _runtimeMissing === null ? void 0 : _runtimeMissing,
			missingWarn: _missingWarn,
			fallbackWarn: _fallbackWarn,
			fallbackFormat: _fallbackFormat,
			unresolving: true,
			postTranslation: _postTranslation === null ? void 0 : _postTranslation,
			warnHtmlMessage: _warnHtmlMessage,
			escapeParameter: _escapeParameter,
			messageResolver: options.messageResolver,
			messageCompiler: options.messageCompiler,
			__meta: { framework: "vue" }
		};
		ctxOptions.datetimeFormats = _datetimeFormats.value;
		ctxOptions.numberFormats = _numberFormats.value;
		const ctx = createCoreContext(ctxOptions);
		_isGlobal && setFallbackContext(ctx);
		return ctx;
	};
	_context = getCoreContext();
	updateFallbackLocale(_context, _locale.value, _fallbackLocale.value);
	function trackReactivityValues() {
		return [
			_locale.value,
			_fallbackLocale.value,
			_messages.value,
			_datetimeFormats.value,
			_numberFormats.value
		];
	}
	const locale = computed({
		get: () => _locale.value,
		set: (val) => {
			_context.locale = val;
			_locale.value = val;
		}
	});
	function withRootFallbackContext(fn) {
		if (!_isGlobal) _context.fallbackContext = getFallbackContext();
		try {
			return fn();
		} finally {
			if (!_isGlobal) _context.fallbackContext = void 0;
		}
	}
	function updateFallbackLocaleWithRoot(fallback) {
		withRootFallbackContext(() => updateFallbackLocale(_context, _locale.value, fallback));
	}
	const fallbackLocale = computed({
		get: () => _fallbackLocale.value,
		set: (val) => {
			_fallbackLocale.value = val;
			_context.fallbackLocale = _fallbackLocale.value;
			updateFallbackLocaleWithRoot(_fallbackLocale.value);
		}
	});
	const messages = computed(() => _messages.value);
	const datetimeFormats = /* #__PURE__*/ computed(() => _datetimeFormats.value);
	const numberFormats = /* #__PURE__*/ computed(() => _numberFormats.value);
	function getPostTranslationHandler() {
		return isFunction(_postTranslation) ? _postTranslation : null;
	}
	function setPostTranslationHandler(handler) {
		_postTranslation = handler;
		_context.postTranslation = handler;
	}
	function getMissingHandler() {
		return _missing;
	}
	function setMissingHandler(handler) {
		_runtimeMissing = isFunction(handler) ? defineCoreMissingHandler(handler) : null;
		_missing = isFunction(handler) ? handler : null;
		_context.missing = _runtimeMissing;
	}
	function isResolvedTranslateMessage(type, arg) {
		return type !== "translate" || !arg.resolvedMessage;
	}
	const wrapWithDeps = (fn, argumentParser, warnType, fallbackSuccess, fallbackFail, successCondition) => {
		trackReactivityValues();
		let ret;
		try {
			if (process.env.NODE_ENV !== "production" || __INTLIFY_PROD_DEVTOOLS__);
			ret = withRootFallbackContext(() => fn(_context));
		} finally {
			if (process.env.NODE_ENV !== "production" || __INTLIFY_PROD_DEVTOOLS__);
		}
		if (warnType !== "translate exists" && isNumber(ret) && ret === -1 || warnType === "translate exists" && !ret) {
			const [key, arg2, arg3] = argumentParser();
			if (process.env.NODE_ENV !== "production" && __root && isString(key) && isResolvedTranslateMessage(warnType, arg2)) {
				const options = (warnType === "translate" ? arg2 : arg3) || {};
				const missingWarn = isBoolean(options.missingWarn) ? options.missingWarn : _missingWarn;
				const fallbackWarn = isBoolean(options.fallbackWarn) ? options.fallbackWarn : _fallbackWarn;
				if (_fallbackRoot && (isTranslateFallbackWarn(fallbackWarn, key) || isTranslateMissingWarn(missingWarn, key))) warn(getWarnMessage(I18nWarnCodes.FALLBACK_TO_ROOT, {
					key,
					type: warnType
				}));
				if (process.env.NODE_ENV !== "production") {
					const { __v_emitter: emitter } = _context;
					if (emitter && _fallbackRoot) emitter.emit("fallback", {
						type: warnType,
						key,
						to: "global",
						groupId: toDevtoolsGroupId(warnType, key)
					});
				}
			}
			return __root && _fallbackRoot ? fallbackSuccess(__root) : fallbackFail(key);
		} else if (successCondition(ret)) return ret;
		else
 /* istanbul ignore next */
		throw createI18nError(I18nErrorCodes.UNEXPECTED_RETURN_TYPE);
	};
	function t(...args) {
		return wrapWithDeps((context) => Reflect.apply(translate, null, [context, ...args]), () => parseTranslateArgs(...args), "translate", (root) => Reflect.apply(root.t, root, [...args]), (key) => key, (val) => isString(val));
	}
	function rt(...args) {
		const [arg1, arg2, arg3] = args;
		if (arg3 && !isObject(arg3)) throw createI18nError(I18nErrorCodes.INVALID_ARGUMENT);
		return t(...[
			arg1,
			arg2,
			assign({ resolvedMessage: true }, arg3 || {})
		]);
	}
	function d(...args) {
		return wrapWithDeps((context) => Reflect.apply(datetime, null, [context, ...args]), () => parseDateTimeArgs(...args), "datetime format", (root) => Reflect.apply(root.d, root, [...args]), () => "", (val) => isString(val) || isArray(val));
	}
	function n(...args) {
		return wrapWithDeps((context) => Reflect.apply(number, null, [context, ...args]), () => parseNumberArgs(...args), "number format", (root) => Reflect.apply(root.n, root, [...args]), () => "", (val) => isString(val) || isArray(val));
	}
	function normalize(values) {
		return values.map((val) => isString(val) || isNumber(val) || isBoolean(val) ? createTextNode(String(val)) : val);
	}
	const interpolate = (val) => val;
	const processor = {
		normalize,
		interpolate,
		type: "vnode"
	};
	function translateVNode(...args) {
		return wrapWithDeps((context) => {
			let ret;
			const _context = context;
			try {
				_context.processor = processor;
				ret = Reflect.apply(translate, null, [_context, ...args]);
			} finally {
				_context.processor = null;
			}
			return ret;
		}, () => parseTranslateArgs(...args), "translate", (root) => root[TranslateVNodeSymbol](...args), (key) => [createTextNode(key)], (val) => isArray(val));
	}
	function numberParts(...args) {
		return wrapWithDeps((context) => Reflect.apply(number, null, [context, ...args]), () => parseNumberArgs(...args), "number format", (root) => root[NumberPartsSymbol](...args), NOOP_RETURN_ARRAY, (val) => isString(val) || isArray(val));
	}
	function datetimeParts(...args) {
		return wrapWithDeps((context) => Reflect.apply(datetime, null, [context, ...args]), () => parseDateTimeArgs(...args), "datetime format", (root) => root[DatetimePartsSymbol](...args), NOOP_RETURN_ARRAY, (val) => isString(val) || isArray(val));
	}
	function setPluralRules(rules) {
		_pluralRules = rules;
		_context.pluralRules = _pluralRules;
	}
	function resolveLocaleMessageValue(locale, key) {
		const message = getLocaleMessage(locale);
		const value = _context.messageResolver(message, key);
		return value === null ? getOwn(message, key) : value;
	}
	function te(key, locale) {
		return wrapWithDeps(() => {
			if (!key) return false;
			const targetLocale = isString(locale) ? locale : _locale.value;
			const locales = isString(locale) ? [targetLocale] : _context.localeFallbacker(_context, _fallbackLocale.value, targetLocale);
			for (let i = 0; i < locales.length; i++) if (isMessageFormat(resolveLocaleMessageValue(locales[i], key))) return true;
			return false;
		}, () => [key], "translate exists", (root) => {
			return Reflect.apply(root.te, root, [key, locale]);
		}, NOOP_RETURN_FALSE, (val) => isBoolean(val));
	}
	function resolveMessages(key) {
		let messages = null;
		const locales = _context.localeFallbacker(_context, _fallbackLocale.value, _locale.value);
		for (let i = 0; i < locales.length; i++) {
			const messageValue = resolveLocaleMessageValue(locales[i], key);
			if (messageValue != null) {
				messages = messageValue;
				break;
			}
		}
		return messages;
	}
	function tm(key) {
		const messages = resolveMessages(key);
		return messages != null ? messages : __root && _fallbackRoot ? __root.tm(key) || {} : {};
	}
	function getLocaleMessage(locale) {
		return getOwn(_messages.value, locale) || {};
	}
	function setLocaleMessage(locale, message) {
		if (isUnsafeLocale(locale)) return;
		if (flatJson) handleFlatJson(message);
		_messages.value[locale] = message;
		_context.messages = _messages.value;
	}
	function mergeLocaleMessage(locale, message) {
		if (isUnsafeLocale(locale)) return;
		_messages.value[locale] = getOwn(_messages.value, locale) || {};
		if (flatJson) handleFlatJson(message);
		deepCopy(message, _messages.value[locale]);
		_context.messages = _messages.value;
	}
	function getDateTimeFormat(locale) {
		return getOwn(_datetimeFormats.value, locale) || {};
	}
	function setDateTimeFormat(locale, format) {
		if (isUnsafeLocale(locale)) return;
		_datetimeFormats.value[locale] = format;
		_context.datetimeFormats = _datetimeFormats.value;
		clearDateTimeFormat(_context, locale, format);
	}
	function mergeDateTimeFormat(locale, format) {
		if (isUnsafeLocale(locale)) return;
		_datetimeFormats.value[locale] = assign(getOwn(_datetimeFormats.value, locale) || {}, format);
		_context.datetimeFormats = _datetimeFormats.value;
		clearDateTimeFormat(_context, locale, format);
	}
	function getNumberFormat(locale) {
		return getOwn(_numberFormats.value, locale) || {};
	}
	function setNumberFormat(locale, format) {
		if (isUnsafeLocale(locale)) return;
		_numberFormats.value[locale] = format;
		_context.numberFormats = _numberFormats.value;
		clearNumberFormat(_context, locale, format);
	}
	function mergeNumberFormat(locale, format) {
		if (isUnsafeLocale(locale)) return;
		_numberFormats.value[locale] = assign(getOwn(_numberFormats.value, locale) || {}, format);
		_context.numberFormats = _numberFormats.value;
		clearNumberFormat(_context, locale, format);
	}
	composerID++;
	watch(_fallbackLocale, () => updateFallbackLocaleWithRoot(_fallbackLocale.value), {
		deep: true,
		flush: "sync"
	});
	if (__root && inBrowser) {
		watch(__root.locale, (val) => {
			if (_inheritLocale) {
				_locale.value = val;
				_context.locale = val;
				updateFallbackLocale(_context, _locale.value, _fallbackLocale.value);
			}
		});
		watch(__root.fallbackLocale, (val) => {
			if (_inheritLocale) {
				_fallbackLocale.value = val;
				_context.fallbackLocale = _fallbackLocale.value;
				updateFallbackLocale(_context, _locale.value, _fallbackLocale.value);
			}
		});
	}
	const composer = {
		id: composerID,
		locale,
		fallbackLocale,
		get inheritLocale() {
			return _inheritLocale;
		},
		set inheritLocale(val) {
			_inheritLocale = val;
			if (val && __root) {
				locale.value = __root.locale.value;
				fallbackLocale.value = __root.fallbackLocale.value;
			}
		},
		get availableLocales() {
			return Object.keys(_messages.value).sort();
		},
		messages,
		get modifiers() {
			return _modifiers;
		},
		get pluralRules() {
			return _pluralRules || {};
		},
		get isGlobal() {
			return _isGlobal;
		},
		get missingWarn() {
			return _missingWarn;
		},
		set missingWarn(val) {
			_missingWarn = val;
			_context.missingWarn = _missingWarn;
		},
		get fallbackWarn() {
			return _fallbackWarn;
		},
		set fallbackWarn(val) {
			_fallbackWarn = val;
			_context.fallbackWarn = _fallbackWarn;
		},
		get fallbackRoot() {
			return _fallbackRoot;
		},
		set fallbackRoot(val) {
			_fallbackRoot = val;
		},
		get fallbackFormat() {
			return _fallbackFormat;
		},
		set fallbackFormat(val) {
			_fallbackFormat = val;
			_context.fallbackFormat = _fallbackFormat;
		},
		get warnHtmlMessage() {
			return _warnHtmlMessage;
		},
		set warnHtmlMessage(val) {
			_warnHtmlMessage = val;
			_context.warnHtmlMessage = val;
		},
		get escapeParameter() {
			return _escapeParameter;
		},
		set escapeParameter(val) {
			_escapeParameter = val;
			_context.escapeParameter = val;
		},
		t,
		getLocaleMessage,
		setLocaleMessage,
		mergeLocaleMessage,
		getPostTranslationHandler,
		setPostTranslationHandler,
		getMissingHandler,
		setMissingHandler,
		[SetPluralRulesSymbol]: setPluralRules
	};
	composer.datetimeFormats = datetimeFormats;
	composer.numberFormats = numberFormats;
	composer.rt = rt;
	composer.te = te;
	composer.tm = tm;
	composer.d = d;
	composer.n = n;
	composer.getDateTimeFormat = getDateTimeFormat;
	composer.setDateTimeFormat = setDateTimeFormat;
	composer.mergeDateTimeFormat = mergeDateTimeFormat;
	composer.getNumberFormat = getNumberFormat;
	composer.setNumberFormat = setNumberFormat;
	composer.mergeNumberFormat = mergeNumberFormat;
	composer[InejctWithOptionSymbol] = __injectWithOption;
	composer[TranslateVNodeSymbol] = translateVNode;
	composer[DatetimePartsSymbol] = datetimeParts;
	composer[NumberPartsSymbol] = numberParts;
	if (process.env.NODE_ENV !== "production") {
		composer[EnableEmitter] = (emitter) => {
			_context.__v_emitter = emitter;
		};
		composer[DisableEmitter] = () => {
			_context.__v_emitter = void 0;
		};
	}
	return composer;
}
var invertedWarnRegExps = /* @__PURE__ */ new WeakMap();
function invertWarn(warn) {
	if (!isRegExp(warn)) return !warn;
	let inverted = invertedWarnRegExps.get(warn);
	if (!inverted) {
		inverted = new RegExp(`^(?![\\s\\S]*(?:${warn.source}))`, warn.flags.replace(/[gy]/g, ""));
		invertedWarnRegExps.set(warn, inverted);
		invertedWarnRegExps.set(inverted, warn);
	}
	return inverted;
}
/**
* Convert to I18n Composer Options from VueI18n Options
*
* @internal
*/
function convertComposerOptions(options) {
	const locale = isString(options.locale) ? options.locale : DEFAULT_LOCALE;
	const fallbackLocale = isString(options.fallbackLocale) || isArray(options.fallbackLocale) || isPlainObject(options.fallbackLocale) || options.fallbackLocale === false ? options.fallbackLocale : locale;
	const missing = isFunction(options.missing) ? options.missing : void 0;
	const missingWarn = isBoolean(options.silentTranslationWarn) || isRegExp(options.silentTranslationWarn) ? invertWarn(options.silentTranslationWarn) : true;
	const fallbackWarn = isBoolean(options.silentFallbackWarn) || isRegExp(options.silentFallbackWarn) ? invertWarn(options.silentFallbackWarn) : true;
	const fallbackRoot = isBoolean(options.fallbackRoot) ? options.fallbackRoot : true;
	const fallbackFormat = !!options.formatFallbackMessages;
	const modifiers = isPlainObject(options.modifiers) ? options.modifiers : {};
	const pluralizationRules = options.pluralizationRules;
	const postTranslation = isFunction(options.postTranslation) ? options.postTranslation : void 0;
	const warnHtmlMessage = isString(options.warnHtmlInMessage) ? options.warnHtmlInMessage !== "off" : true;
	const escapeParameter = !!options.escapeParameterHtml;
	const inheritLocale = isBoolean(options.sync) ? options.sync : true;
	let messages = options.messages;
	if (isPlainObject(options.sharedMessages)) {
		const sharedMessages = options.sharedMessages;
		messages = Object.keys(sharedMessages).reduce((messages, locale) => {
			if (isUnsafeLocale(locale)) return messages;
			assign(getOwn(messages, locale) || (messages[locale] = {}), sharedMessages[locale]);
			return messages;
		}, messages || {});
	}
	const { __i18n, __root, __injectWithOption } = options;
	const datetimeFormats = options.datetimeFormats;
	const numberFormats = options.numberFormats;
	const flatJson = options.flatJson;
	return {
		locale,
		fallbackLocale,
		messages,
		flatJson,
		datetimeFormats,
		numberFormats,
		missing,
		missingWarn,
		fallbackWarn,
		fallbackRoot,
		fallbackFormat,
		modifiers,
		pluralRules: pluralizationRules,
		postTranslation,
		warnHtmlMessage,
		escapeParameter,
		messageResolver: options.messageResolver,
		inheritLocale,
		__i18n,
		__root,
		__injectWithOption
	};
}
/**
* create VueI18n interface factory
*
* @internal
*
* @deprecated will be removed at vue-i18n v12
*/
function createVueI18n(options = {}) {
	const composer = createComposer(convertComposerOptions(options));
	const { __extender } = options;
	const vueI18n = {
		id: composer.id,
		get locale() {
			return composer.locale.value;
		},
		set locale(val) {
			composer.locale.value = val;
		},
		get fallbackLocale() {
			return composer.fallbackLocale.value;
		},
		set fallbackLocale(val) {
			composer.fallbackLocale.value = val;
		},
		get messages() {
			return composer.messages.value;
		},
		get datetimeFormats() {
			return composer.datetimeFormats.value;
		},
		get numberFormats() {
			return composer.numberFormats.value;
		},
		get availableLocales() {
			return composer.availableLocales;
		},
		get missing() {
			return composer.getMissingHandler();
		},
		set missing(handler) {
			composer.setMissingHandler(handler);
		},
		get silentTranslationWarn() {
			return invertWarn(composer.missingWarn);
		},
		set silentTranslationWarn(val) {
			composer.missingWarn = invertWarn(val);
		},
		get silentFallbackWarn() {
			return invertWarn(composer.fallbackWarn);
		},
		set silentFallbackWarn(val) {
			composer.fallbackWarn = invertWarn(val);
		},
		get modifiers() {
			return composer.modifiers;
		},
		get formatFallbackMessages() {
			return composer.fallbackFormat;
		},
		set formatFallbackMessages(val) {
			composer.fallbackFormat = val;
		},
		get postTranslation() {
			return composer.getPostTranslationHandler();
		},
		set postTranslation(handler) {
			composer.setPostTranslationHandler(handler);
		},
		get sync() {
			return composer.inheritLocale;
		},
		set sync(val) {
			composer.inheritLocale = val;
		},
		get warnHtmlInMessage() {
			return composer.warnHtmlMessage ? "warn" : "off";
		},
		set warnHtmlInMessage(val) {
			composer.warnHtmlMessage = val !== "off";
		},
		get escapeParameterHtml() {
			return composer.escapeParameter;
		},
		set escapeParameterHtml(val) {
			composer.escapeParameter = val;
		},
		get pluralizationRules() {
			return composer.pluralRules || {};
		},
		__composer: composer,
		t(...args) {
			return Reflect.apply(composer.t, composer, [...args]);
		},
		rt(...args) {
			return Reflect.apply(composer.rt, composer, [...args]);
		},
		te(key, locale) {
			return composer.te(key, locale);
		},
		tm(key) {
			return composer.tm(key);
		},
		getLocaleMessage(locale) {
			return composer.getLocaleMessage(locale);
		},
		setLocaleMessage(locale, message) {
			composer.setLocaleMessage(locale, message);
		},
		mergeLocaleMessage(locale, message) {
			composer.mergeLocaleMessage(locale, message);
		},
		d(...args) {
			return Reflect.apply(composer.d, composer, [...args]);
		},
		getDateTimeFormat(locale) {
			return composer.getDateTimeFormat(locale);
		},
		setDateTimeFormat(locale, format) {
			composer.setDateTimeFormat(locale, format);
		},
		mergeDateTimeFormat(locale, format) {
			composer.mergeDateTimeFormat(locale, format);
		},
		n(...args) {
			return Reflect.apply(composer.n, composer, [...args]);
		},
		getNumberFormat(locale) {
			return composer.getNumberFormat(locale);
		},
		setNumberFormat(locale, format) {
			composer.setNumberFormat(locale, format);
		},
		mergeNumberFormat(locale, format) {
			composer.mergeNumberFormat(locale, format);
		}
	};
	vueI18n.__extender = __extender;
	if (process.env.NODE_ENV !== "production") {
		vueI18n.__enableEmitter = (emitter) => {
			const __composer = composer;
			__composer[EnableEmitter] && __composer[EnableEmitter](emitter);
		};
		vueI18n.__disableEmitter = () => {
			const __composer = composer;
			__composer[DisableEmitter] && __composer[DisableEmitter]();
		};
	}
	return vueI18n;
}
/**
* Supports compatibility for legacy vue-i18n APIs
* This mixin is used when we use vue-i18n@v9.x or later
*/
function defineMixin(vuei18n, composer, i18n) {
	return {
		beforeCreate() {
			const instance = getCurrentInstance();
			/* istanbul ignore if */
			if (!instance) throw createI18nError(I18nErrorCodes.UNEXPECTED_ERROR);
			const options = this.$options;
			if (options.i18n) {
				const optionsI18n = assign({}, options.i18n);
				if (options.__i18n) optionsI18n.__i18n = options.__i18n;
				optionsI18n.__root = composer;
				if (this === this.$root) this.$i18n = mergeToGlobal(vuei18n, optionsI18n);
				else {
					optionsI18n.__injectWithOption = true;
					optionsI18n.__extender = i18n.__vueI18nExtend;
					this.$i18n = createVueI18n(optionsI18n);
					const _vueI18n = this.$i18n;
					if (_vueI18n.__extender) _vueI18n.__disposer = _vueI18n.__extender(this.$i18n);
				}
			} else if (options.__i18n) {
				if (this === this.$root) this.$i18n = mergeToGlobal(vuei18n, options);
				else {
					this.$i18n = createVueI18n({
						__i18n: options.__i18n,
						__injectWithOption: true,
						__extender: i18n.__vueI18nExtend,
						__root: composer
					});
					const _vueI18n = this.$i18n;
					if (_vueI18n.__extender) _vueI18n.__disposer = _vueI18n.__extender(this.$i18n);
				}
			} else this.$i18n = vuei18n;
			if (options.__i18nGlobal) adjustI18nResources(composer, options, options);
			this.$t = (...args) => this.$i18n.t(...args);
			this.$rt = (...args) => this.$i18n.rt(...args);
			this.$te = (key, locale) => this.$i18n.te(key, locale);
			this.$d = (...args) => this.$i18n.d(...args);
			this.$n = (...args) => this.$i18n.n(...args);
			this.$tm = (key) => this.$i18n.tm(key);
			i18n.__setInstance(instance, this.$i18n);
			const vueI18n = this.$i18n;
			onInstanceScopeDispose(instance, () => {
				if (vueI18n.__disposer) {
					vueI18n.__disposer();
					delete vueI18n.__disposer;
					delete vueI18n.__extender;
				}
				i18n.__deleteInstance(instance);
			});
		},
		mounted() {
			/* istanbul ignore if */
			if ((process.env.NODE_ENV !== "production" || false) && false);
		},
		unmounted() {
			const instance = getCurrentInstance();
			/* istanbul ignore if */
			if (!instance) throw createI18nError(I18nErrorCodes.UNEXPECTED_ERROR);
			const _vueI18n = this.$i18n;
			/* istanbul ignore if */
			if ((process.env.NODE_ENV !== "production" || false) && false);
			if (!_vueI18n) return;
			delete this.$t;
			delete this.$rt;
			delete this.$te;
			delete this.$d;
			delete this.$n;
			delete this.$tm;
			if (_vueI18n?.__disposer) {
				_vueI18n.__disposer();
				delete _vueI18n.__disposer;
				delete _vueI18n.__extender;
			}
			i18n.__deleteInstance(instance);
			delete this.$i18n;
		}
	};
}
function mergeToGlobal(g, options) {
	g.locale = options.locale || g.locale;
	g.fallbackLocale = options.fallbackLocale || g.fallbackLocale;
	g.missing = options.missing || g.missing;
	g.silentTranslationWarn = options.silentTranslationWarn || g.silentFallbackWarn;
	g.silentFallbackWarn = options.silentFallbackWarn || g.silentFallbackWarn;
	g.formatFallbackMessages = options.formatFallbackMessages || g.formatFallbackMessages;
	g.postTranslation = options.postTranslation || g.postTranslation;
	g.warnHtmlInMessage = options.warnHtmlInMessage || g.warnHtmlInMessage;
	g.escapeParameterHtml = options.escapeParameterHtml || g.escapeParameterHtml;
	g.sync = options.sync || g.sync;
	g.__composer[SetPluralRulesSymbol](options.pluralizationRules || g.pluralizationRules);
	const messages = getLocaleMessages(g.locale, {
		messages: options.messages,
		__i18n: options.__i18n
	});
	Object.keys(messages).forEach((locale) => g.mergeLocaleMessage(locale, messages[locale]));
	if (options.datetimeFormats) Object.keys(options.datetimeFormats).forEach((locale) => g.mergeDateTimeFormat(locale, options.datetimeFormats[locale]));
	if (options.numberFormats) Object.keys(options.numberFormats).forEach((locale) => g.mergeNumberFormat(locale, options.numberFormats[locale]));
	return g;
}
var baseFormatProps = {
	tag: { type: [String, Object] },
	locale: { type: String },
	scope: {
		type: String,
		validator: (val) => val === "parent" || val === "global",
		default: "parent"
	},
	i18n: { type: Object }
};
function getInterpolateArg({ slots }, keys) {
	if (keys.length === 1 && keys[0] === "default") return (slots.default ? slots.default() : []).reduce((slot, current) => {
		return [...slot, ...current.type === Fragment ? current.children : [current]];
	}, []);
	else return keys.reduce((arg, key) => {
		const slot = slots[key];
		if (slot) arg[key] = slot();
		return arg;
	}, create$2());
}
function getFragmentableTag() {
	return Fragment;
}
/**
* export the public type for h/tsx inference
* also to avoid inline import() in generated d.ts files
*/
/**
* Translation Component
*
* @remarks
* See the following items for property about details
*
* @VueI18nSee [TranslationProps](component#translationprops)
* @VueI18nSee [BaseFormatProps](component#baseformatprops)
* @VueI18nSee [Component Interpolation](../guide/advanced/component)
*
* @example
* ```html
* <div id="app">
*   <!-- ... -->
*   <i18n keypath="term" tag="label" for="tos">
*     <a :href="url" target="_blank">{{ $t('tos') }}</a>
*   </i18n>
*   <!-- ... -->
* </div>
* ```
* ```js
* import { createApp } from 'vue'
* import { createI18n } from 'vue-i18n'
*
* const messages = {
*   en: {
*     tos: 'Term of Service',
*     term: 'I accept xxx {0}.'
*   },
*   ja: {
*     tos: '利用規約',
*     term: '私は xxx の{0}に同意します。'
*   }
* }
*
* const i18n = createI18n({
*   locale: 'en',
*   messages
* })
*
* const app = createApp({
*   data: {
*     url: '/term'
*   }
* }).use(i18n).mount('#app')
* ```
*
* @VueI18nComponent
*/
var Translation = /* @__PURE__ */ defineComponent({
	name: "i18n-t",
	props: assign({
		keypath: {
			type: String,
			required: true
		},
		plural: {
			type: [Number, String],
			validator: (val) => isNumber(val) || !isNaN(val)
		}
	}, baseFormatProps),
	setup(props, context) {
		const { slots, attrs } = context;
		const i18n = props.i18n || useI18n({
			useScope: props.scope,
			__useComponent: true
		});
		return () => {
			const renderChildren = () => {
				const keys = Object.keys(slots).filter((key) => key[0] !== "_");
				const options = create$2();
				if (props.locale) options.locale = props.locale;
				if (props.plural !== void 0) options.plural = isString(props.plural) ? +props.plural : props.plural;
				const arg = getInterpolateArg(context, keys);
				return i18n[TranslateVNodeSymbol](props.keypath, arg, options);
			};
			const assignedAttrs = assign(create$2(), attrs);
			const tag = isString(props.tag) || isObject(props.tag) ? props.tag : getFragmentableTag();
			return isObject(tag) ? h(tag, assignedAttrs, { default: renderChildren }) : h(tag, assignedAttrs, renderChildren());
		};
	}
});
function isVNode(target) {
	return isArray(target) && !isString(target[0]);
}
function renderFormatter(props, context, slotKeys, partFormatter) {
	const { slots, attrs } = context;
	return () => {
		const renderChildren = () => {
			const options = { part: true };
			let overrides = create$2();
			if (props.locale) options.locale = props.locale;
			if (isString(props.format)) options.key = props.format;
			else if (isObject(props.format)) {
				if (isString(props.format.key)) options.key = props.format.key;
				overrides = Object.keys(props.format).reduce((options, prop) => {
					return slotKeys.includes(prop) ? assign(create$2(), options, { [prop]: props.format[prop] }) : options;
				}, create$2());
			}
			const parts = partFormatter(...[
				props.value,
				options,
				overrides
			]);
			let children = [options.key];
			if (isArray(parts)) children = parts.map((part, index) => {
				const slot = slots[part.type];
				const node = slot ? slot({
					[part.type]: part.value,
					index,
					parts
				}) : [part.value];
				if (isVNode(node)) node[0].key = `${part.type}-${index}`;
				return node;
			});
			else if (isString(parts)) children = [parts];
			return children;
		};
		const assignedAttrs = assign(create$2(), attrs);
		const tag = isString(props.tag) || isObject(props.tag) ? props.tag : getFragmentableTag();
		return isObject(tag) ? h(tag, assignedAttrs, { default: renderChildren }) : h(tag, assignedAttrs, renderChildren());
	};
}
/**
* export the public type for h/tsx inference
* also to avoid inline import() in generated d.ts files
*/
/**
* Number Format Component
*
* @remarks
* See the following items for property about details
*
* @VueI18nSee [FormattableProps](component#formattableprops)
* @VueI18nSee [BaseFormatProps](component#baseformatprops)
* @VueI18nSee [Custom Formatting](../guide/essentials/number#custom-formatting)
*
* @VueI18nDanger
* Not supported IE, due to no support `Intl.NumberFormat#formatToParts` in [IE](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat/formatToParts)
*
* If you want to use it, you need to use [polyfill](https://github.com/formatjs/formatjs/tree/main/packages/intl-numberformat)
*
* @VueI18nComponent
*/
var NumberFormat = /* @__PURE__ */ defineComponent({
	name: "i18n-n",
	props: assign({
		value: {
			type: Number,
			required: true
		},
		format: { type: [String, Object] }
	}, baseFormatProps),
	setup(props, context) {
		const i18n = props.i18n || useI18n({
			useScope: props.scope,
			__useComponent: true
		});
		return renderFormatter(props, context, NUMBER_FORMAT_OPTIONS_KEYS, (...args) => i18n[NumberPartsSymbol](...args));
	}
});
function getComposer$1(i18n, instance) {
	const i18nInternal = i18n;
	if (i18n.mode === "composition") return i18nInternal.__getInstance(instance) || i18n.global;
	else {
		const vueI18n = i18nInternal.__getInstance(instance);
		return vueI18n != null ? vueI18n.__composer : i18n.global.__composer;
	}
}
/**
* @deprecated will be removed at vue-i18n v12
*/
function vTDirective(i18n) {
	const _process = (binding) => {
		if (process.env.NODE_ENV !== "production") warnOnce(getWarnMessage(I18nWarnCodes.DEPRECATE_TRANSLATE_CUSTOME_DIRECTIVE));
		const { instance, value } = binding;
		/* istanbul ignore if */
		if (!instance || !instance.$) throw createI18nError(I18nErrorCodes.UNEXPECTED_ERROR);
		const composer = getComposer$1(i18n, instance.$);
		const parsedValue = parseValue(value);
		return [Reflect.apply(composer.t, composer, [...makeParams(parsedValue)]), composer];
	};
	const register = (el, binding) => {
		const [textContent, composer] = _process(binding);
		if (inBrowser) {
			const scope = getInstanceScope(binding.instance.$);
			if (scope.active) el.__i18nWatcher = scope.run(() => watch(composer.locale, () => {
				binding.instance && binding.instance.$forceUpdate();
			}));
		}
		el.__composer = composer;
		el.textContent = textContent;
	};
	const unregister = (el) => {
		if (inBrowser && el.__i18nWatcher) {
			el.__i18nWatcher();
			el.__i18nWatcher = void 0;
			delete el.__i18nWatcher;
		}
		if (el.__composer) {
			el.__composer = void 0;
			delete el.__composer;
		}
	};
	const update = (el, { value }) => {
		if (el.__composer) {
			const composer = el.__composer;
			const parsedValue = parseValue(value);
			el.textContent = Reflect.apply(composer.t, composer, [...makeParams(parsedValue)]);
		}
	};
	const getSSRProps = (binding) => {
		const [textContent] = _process(binding);
		return { textContent };
	};
	return {
		created: register,
		unmounted: unregister,
		beforeUpdate: update,
		getSSRProps
	};
}
function parseValue(value) {
	if (isString(value)) return { path: value };
	else if (isPlainObject(value)) {
		if (!("path" in value)) throw createI18nError(I18nErrorCodes.REQUIRED_VALUE, "path");
		return value;
	} else throw createI18nError(I18nErrorCodes.INVALID_VALUE);
}
function makeParams(value) {
	const { path, locale, args, choice, plural } = value;
	const options = {};
	const named = args || {};
	if (isString(locale)) options.locale = locale;
	if (isNumber(choice)) options.plural = choice;
	if (isNumber(plural)) options.plural = plural;
	return [
		path,
		named,
		options
	];
}
function apply(app, i18n, ...options) {
	const pluginOptions = isPlainObject(options[0]) ? options[0] : {};
	if (isBoolean(pluginOptions.globalInstall) ? pluginOptions.globalInstall : true) {
		[Translation.name, "I18nT"].forEach((name) => app.component(name, Translation));
		[NumberFormat.name, "I18nN"].forEach((name) => app.component(name, NumberFormat));
		[DatetimeFormat.name, "I18nD"].forEach((name) => app.component(name, DatetimeFormat));
	}
	app.directive("t", vTDirective(i18n));
}
/**
* Injection key for {@link useI18n}
*
* @remarks
* The global injection key for I18n instances with `useI18n`. this injection key is used in Web Components.
* Specify the i18n instance created by {@link createI18n} together with `provide` function.
*
* @VueI18nGeneral
*/
var I18nInjectionKey = /* #__PURE__*/ makeSymbol("global-vue-i18n");
function createI18n(options = {}) {
	const __legacyMode = __VUE_I18N_LEGACY_API__ && isBoolean(options.legacy) ? options.legacy : __VUE_I18N_LEGACY_API__;
	if (process.env.NODE_ENV !== "production" && __legacyMode) warnOnce(getWarnMessage(I18nWarnCodes.DEPRECATE_LEGACY_MODE));
	const __globalInjection = isBoolean(options.globalInjection) ? options.globalInjection : true;
	const __instances = /* @__PURE__ */ new Map();
	const [globalScope, __global] = createGlobal(options, __legacyMode);
	const symbol = /* #__PURE__*/ makeSymbol(process.env.NODE_ENV !== "production" ? "vue-i18n" : "");
	function __getInstance(component) {
		return __instances.get(component) || null;
	}
	function __setInstance(component, instance) {
		__instances.set(component, instance);
	}
	function __deleteInstance(component) {
		__instances.delete(component);
	}
	const i18n = {
		get mode() {
			return __VUE_I18N_LEGACY_API__ && __legacyMode ? "legacy" : "composition";
		},
		install(app, ...options) {
			if ((process.env.NODE_ENV !== "production" || false) && false);
			app.__VUE_I18N_SYMBOL__ = symbol;
			app.provide(app.__VUE_I18N_SYMBOL__, i18n);
			if (isPlainObject(options[0])) {
				const opts = options[0];
				i18n.__composerExtend = opts.__composerExtend;
				i18n.__vueI18nExtend = opts.__vueI18nExtend;
			}
			let globalReleaseHandler = null;
			if (!__legacyMode && __globalInjection) globalReleaseHandler = injectGlobalFields(app, i18n.global);
			if (__VUE_I18N_FULL_INSTALL__) apply(app, i18n, ...options);
			if (__VUE_I18N_LEGACY_API__ && __legacyMode) app.mixin(defineMixin(__global, __global.__composer, i18n));
			const unmountApp = app.unmount;
			app.unmount = () => {
				globalReleaseHandler && globalReleaseHandler();
				i18n.dispose();
				unmountApp();
			};
			if ((process.env.NODE_ENV !== "production" || false) && false);
		},
		get global() {
			return __global;
		},
		dispose() {
			globalScope.stop();
		},
		__instances,
		__getInstance,
		__setInstance,
		__deleteInstance
	};
	return i18n;
}
function useI18n(options = {}) {
	const instance = getCurrentInstance();
	if (instance == null) throw createI18nError(I18nErrorCodes.MUST_BE_CALL_SETUP_TOP);
	if (!instance.isCE && instance.appContext.app != null && !instance.appContext.app.__VUE_I18N_SYMBOL__) throw createI18nError(I18nErrorCodes.NOT_INSTALLED);
	const i18n = getI18nInstance(instance);
	const gl = getGlobalComposer(i18n);
	const componentOptions = getComponentOptions(instance);
	const scope = getScope(options, componentOptions);
	if (scope === "global") {
		adjustI18nResources(gl, options, componentOptions);
		return gl;
	}
	if (scope === "parent") {
		let composer = getComposer(i18n, instance, options.__useComponent);
		if (composer == null) {
			if (process.env.NODE_ENV !== "production") warn(getWarnMessage(I18nWarnCodes.NOT_FOUND_PARENT_SCOPE));
			composer = gl;
		}
		return composer;
	}
	if (scope === "isolated") {
		if (i18n.mode !== "composition") throw createI18nError(I18nErrorCodes.NOT_AVAILABLE_COMPOSITION_IN_LEGACY);
		const i18nInternalIso = i18n;
		const composerOptions = assign({}, options);
		composerOptions.__root = getComposer(i18n, instance) || gl;
		const composer = createComposer(composerOptions);
		if (i18nInternalIso.__composerExtend) composer[DisposeSymbol] = i18nInternalIso.__composerExtend(composer);
		if ((process.env.NODE_ENV !== "production" || false) && false);
		if (getCurrentScope()) onScopeDispose(() => {
			if ((process.env.NODE_ENV !== "production" || false) && false);
			const dispose = composer[DisposeSymbol];
			if (dispose) {
				dispose();
				delete composer[DisposeSymbol];
			}
		});
		return composer;
	}
	const i18nInternal = i18n;
	let composer = i18nInternal.__getInstance(instance);
	if (composer == null) {
		const composerOptions = assign({}, options);
		if ("__i18n" in componentOptions) composerOptions.__i18n = componentOptions.__i18n;
		if (gl) composerOptions.__root = gl;
		composer = createComposer(composerOptions);
		if (i18nInternal.__composerExtend) composer[DisposeSymbol] = i18nInternal.__composerExtend(composer);
		i18nInternal.__setInstance(instance, composer);
		setupLifeCycle(i18nInternal, instance, composer);
	} else if (process.env.NODE_ENV !== "production" && scope === "local") warn(getWarnMessage(I18nWarnCodes.DUPLICATE_USE_I18N_CALLING));
	return composer;
}
function createGlobal(options, legacyMode) {
	const scope = effectScope();
	const obj = __VUE_I18N_LEGACY_API__ && legacyMode ? scope.run(() => createVueI18n(options)) : scope.run(() => createComposer(options));
	if (obj == null) throw createI18nError(I18nErrorCodes.UNEXPECTED_ERROR);
	return [scope, obj];
}
function getI18nInstance(instance) {
	const i18n = inject(!instance.isCE ? instance.appContext.app.__VUE_I18N_SYMBOL__ : I18nInjectionKey);
	/* istanbul ignore if */
	if (!i18n) throw createI18nError(!instance.isCE ? I18nErrorCodes.UNEXPECTED_ERROR : I18nErrorCodes.NOT_INSTALLED_WITH_PROVIDE);
	return i18n;
}
function getScope(options, componentOptions) {
	return isEmptyObject(options) ? "__i18n" in componentOptions ? "local" : "global" : !options.useScope ? "local" : options.useScope;
}
function getGlobalComposer(i18n) {
	return i18n.mode === "composition" ? i18n.global : i18n.global.__composer;
}
function getComposer(i18n, target, useComponent = false) {
	let composer = null;
	const root = target.root;
	let current = getParentComponentInstance(target, useComponent);
	while (current != null) {
		const i18nInternal = i18n;
		if (i18n.mode === "composition") composer = i18nInternal.__getInstance(current);
		else if (__VUE_I18N_LEGACY_API__) {
			const vueI18n = i18nInternal.__getInstance(current);
			if (vueI18n != null) {
				composer = vueI18n.__composer;
				if (useComponent && composer && !composer[InejctWithOptionSymbol]) composer = null;
			}
		}
		if (composer != null) break;
		if (root === current) break;
		current = current.parent;
	}
	return composer;
}
function getParentComponentInstance(target, useComponent = false) {
	if (target == null) return null;
	return !useComponent ? target.parent : target.vnode.ctx || target.parent;
}
function setupLifeCycle(i18n, target, composer) {
	onMounted(() => {
		if ((process.env.NODE_ENV !== "production" || false) && false);
	}, target);
	onInstanceScopeDispose(target, () => {
		const _composer = composer;
		if ((process.env.NODE_ENV !== "production" || false) && false);
		i18n.__deleteInstance(target);
		const dispose = _composer[DisposeSymbol];
		if (dispose) {
			dispose();
			delete _composer[DisposeSymbol];
		}
	});
}
var globalExportProps = [
	"locale",
	"fallbackLocale",
	"availableLocales"
];
var globalExportMethods = [
	"t",
	"rt",
	"d",
	"n",
	"tm",
	"te"
];
function injectGlobalFields(app, composer) {
	const i18n = Object.create(null);
	globalExportProps.forEach((prop) => {
		const desc = Object.getOwnPropertyDescriptor(composer, prop);
		if (!desc) throw createI18nError(I18nErrorCodes.UNEXPECTED_ERROR);
		const wrap = isRef(desc.value) ? {
			get() {
				return desc.value.value;
			},
			set(val) {
				desc.value.value = val;
			}
		} : { get() {
			return desc.get && desc.get();
		} };
		Object.defineProperty(i18n, prop, wrap);
	});
	app.config.globalProperties.$i18n = i18n;
	globalExportMethods.forEach((method) => {
		const desc = Object.getOwnPropertyDescriptor(composer, method);
		if (!desc || !desc.value) throw createI18nError(I18nErrorCodes.UNEXPECTED_ERROR);
		Object.defineProperty(app.config.globalProperties, `$${method}`, desc);
	});
	const dispose = () => {
		delete app.config.globalProperties.$i18n;
		globalExportMethods.forEach((method) => {
			delete app.config.globalProperties[`$${method}`];
		});
	};
	return dispose;
}
/**
* Datetime Format Component
*
* @remarks
* See the following items for property about details
*
* @VueI18nSee [FormattableProps](component#formattableprops)
* @VueI18nSee [BaseFormatProps](component#baseformatprops)
* @VueI18nSee [Custom Formatting](../guide/essentials/datetime#custom-formatting)
*
* @VueI18nDanger
* Not supported IE, due to no support `Intl.DateTimeFormat#formatToParts` in [IE](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat/formatToParts)
*
* If you want to use it, you need to use [polyfill](https://github.com/formatjs/formatjs/tree/main/packages/intl-datetimeformat)
*
* @VueI18nComponent
*/
var DatetimeFormat = /* @__PURE__ */ defineComponent({
	name: "i18n-d",
	props: assign({
		value: {
			type: [Number, Date],
			required: true
		},
		format: { type: [String, Object] }
	}, baseFormatProps),
	setup(props, context) {
		const i18n = props.i18n || useI18n({
			useScope: props.scope,
			__useComponent: true
		});
		return renderFormatter(props, context, DATETIME_FORMAT_OPTIONS_KEYS, (...args) => i18n[DatetimePartsSymbol](...args));
	}
});
initFeatureFlags();
registerMessageCompiler(compile);
registerMessageResolver(resolveValue);
registerLocaleFallbacker(fallbackWithLocaleChain);
if (process.env.NODE_ENV !== "production" || __INTLIFY_PROD_DEVTOOLS__) {
	const target = getGlobalThis();
	target.__INTLIFY__ = true;
	setDevToolsHook(target.__INTLIFY_DEVTOOLS_GLOBAL_HOOK__);
}
if (process.env.NODE_ENV !== "production");
// src/public-data.ts
var PublicKey = Symbol("public-snapshot");
var usePublicData = () => inject(PublicKey, shallowRef());
// src/locales/th/account.json
var account_default = {
	"001": "โปรไฟล์ ความปลอดภัย สมาชิก และกิจกรรมทดลองของคุณ",
	"002": "โปรไฟล์",
	"003": "บันทึกโปรไฟล์",
	"004": "ความปลอดภัยบัญชี",
	"005": "เมื่อเปลี่ยนรหัสผ่าน ระบบจะยกเลิก session เดิมทั้งหมด",
	"006": "รหัสผ่านปัจจุบัน",
	"007": "รหัสผ่านใหม่",
	"008": "ยืนยันรหัสผ่านใหม่",
	"009": "เปลี่ยนรหัสผ่าน",
	"010": "Membership และ Loyalty",
	"011": "คะแนนกิจกรรม · เช็กอิน",
	"012": "วัน",
	"013": "เช็กอินวันนี้แล้ว",
	"014": "เช็กอินประจำวัน",
	"015": "Referral และคูปอง",
	"016": "รหัสแนะนำบัญชีทดลอง",
	"017": "บัญชีที่แนะนำสำเร็จ",
	"018": "ส่วนลดสมาชิกและคูปองใช้สิทธิ์ที่ลดได้สูงกว่า ไม่รวมส่วนลดซ้ำ",
	"019": "ใช้คูปองที่ตะกร้าร้านรหัสเกม"
};
var admin_default = {
	stockTitle: "ตรวจสอบและถอนสต็อก",
	stockHelp: "แสดงเฉพาะรหัสอ้างอิง ไม่แสดงรหัสสินค้า ถอนได้เฉพาะรายการที่ยังไม่ส่งมอบและไม่ถูกพัก",
	stockReason: "เหตุผลปรับสต็อก",
	withdrawalAudit: "เหตุผลที่ถอน",
	withdrawalActor: "ผู้ดูแล",
	withdrawn: "ถอนแล้ว",
	delivered: "ส่งมอบแล้ว",
	reserved: "พักสต็อก",
	available: "พร้อมส่งมอบ",
	withdraw: "ถอนสต็อก",
	saved: "บันทึกแล้ว",
	publishing: "เผยแพร่เนื้อหาหลายภาษา",
	seoCenter: "ศูนย์จัดการ SEO และคำแปล",
	newTranslation: "คำแปลใหม่",
	localNotice: "ตรวจข้อความที่ส่งเข้ารอบก่อนอนุมัติ โดยเฉพาะราคา การชำระเงิน และเงื่อนไขบริการ",
	entity: "ประเภทเนื้อหา",
	page: "หน้าเว็บ",
	game: "เกม",
	product: "สินค้า",
	article: "ข่าว/บทความ",
	reference: "รหัสต้นฉบับ เช่น home, policies/payments, ID สินค้า, slug บทความ หรือรหัส FAQ จากรายงาน",
	sourceLanguage: "ภาษาต้นฉบับ",
	targetLanguage: "ภาษาคำแปล",
	slug: "Slug ของคำแปล",
	translationState: "สถานะคำแปล",
	title: "ชื่อเรื่อง",
	description: "คำอธิบาย",
	seoTitle: "ชื่อเรื่อง SEO",
	seoDescription: "คำอธิบาย SEO",
	imageAlt: "ข้อความทดแทนภาพตามภาษา",
	body: "เนื้อหาคำแปล",
	saveTranslation: "บันทึกคำแปลและประวัติ",
	redirects: "จัดการ Redirect",
	sourcePath: "Path ต้นทาง",
	targetPath: "Path ปลายทาง",
	httpStatus: "สถานะ HTTP",
	saveRedirect: "บันทึก Redirect",
	coverage: "รายงานคำแปลที่ยังขาด",
	coverageScope: "ตารางนี้นับต้นฉบับสาธารณะใน CMS และสถานะคำแปลของแต่ละภาษา",
	started: "เริ่มแปลแล้ว",
	published: "เผยแพร่คำแปลแล้ว",
	expected: "จำนวนต้นฉบับสาธารณะ",
	missingByPage: "คำแปลที่ยังขาดรายหน้า",
	publishedSearchPages: "หน้าที่เผยแพร่และค้นหาได้",
	missing: "ยังไม่มีคำแปล",
	sitemapStructuredData: "Sitemap และข้อมูลที่มีโครงสร้าง",
	previewSitemap: "ดูตัวอย่าง XML Sitemap",
	canonicalPage: "หน้า Canonical",
	selectPage: "เลือกหน้า",
	includeSitemapHreflang: "รวมใน Sitemap และ hreflang",
	generateJsonLd: "สร้าง JSON-LD จากเนื้อหาในหน้า",
	saveSeoSettings: "บันทึกการตั้งค่า",
	removeRedirect: "ยกเลิกการเปลี่ยนเส้นทาง"
};
var adminCenter_default = {
	group: {
		"business": "ภาพรวมธุรกิจ",
		"customers": "ลูกค้าและสิทธิ์",
		"catalog": "แค็ตตาล็อก",
		"orders": "คำสั่งซื้อและการเงิน",
		"content": "เนื้อหาและระบบ"
	},
	menu: {
		"dashboard": "แดชบอร์ดธุรกิจ",
		"reports": "รายงาน",
		"customers": "จัดการลูกค้า",
		"roles": "บทบาทและสิทธิ์",
		"membership": "สมาชิก",
		"support": "ฝ่ายช่วยเหลือ",
		"providers": "ผู้ให้บริการ",
		"games": "เกม",
		"packages": "แพ็กเกจ",
		"services": "บริการ",
		"products": "สินค้า",
		"inventory": "สต็อก",
		"orders": "คำสั่งซื้อ",
		"payments": "การชำระเงิน",
		"wallets": "กระเป๋าเงิน",
		"refunds": "คืนเงิน",
		"pricing": "ราคา",
		"promotions": "โปรโมชัน",
		"content": "เนื้อหา",
		"seo": "SEO",
		"notifications": "การแจ้งเตือน",
		"system": "จัดการระบบ",
		"reviews": "ตรวจฉบับร่างและอนุมัติเผยแพร่",
		"images": "รูปภาพ"
	},
	controls: {
		"website": "จัดการเว็บไซต์",
		"merchandising": "จัดการตลาด",
		"studio": "สตูดิโอเนื้อหา",
		"business": "ตั้งค่าธุรกิจ",
		"operations": "ระบบผู้ให้บริการ",
		"sources": "แหล่งข้อมูล"
	},
	field: {
		"id": "รหัส",
		"label": "รายการ",
		"status": "สถานะ",
		"price": "ราคาขาย",
		"cost": "ต้นทุน",
		"previousPrice": "ราคาเดิม",
		"total": "จำนวนรายการ",
		"amount": "จำนวนเงิน",
		"balance": "ยอดคงเหลือ",
		"stock": "สต็อก",
		"updated": "อัปเดตแล้ว",
		"markup": "ส่วนเพิ่มราคา (bps)",
		"interval": "ช่วงเวลา (นาที)",
		"nextRun": "รอบถัดไป",
		"lastAttempt": "ครั้งล่าสุดที่ลอง",
		"lastOutcome": "ผลลัพธ์ล่าสุด",
		"productId": "รหัสสินค้า",
		"actorId": "รหัสผู้ดำเนินการ",
		"submitted": "ส่งเพื่อตรวจสอบแล้ว",
		"decided": "เวลาตัดสินใจ",
		"publishAt": "กำหนดเวลาเผยแพร่",
		"channel": "ช่องทาง",
		"recipients": "ผู้รับ",
		"attempts": "จำนวนครั้งในรอบนี้",
		"lastError": "ข้อผิดพลาดล่าสุด",
		"lastFailure": "ความล้มเหลวล่าสุด"
	},
	status: {
		"active": "เปิดใช้งาน",
		"suspended": "ระงับ",
		"published": "เผยแพร่แล้ว",
		"draft": "ฉบับร่าง",
		"scheduled": "ตั้งเวลา",
		"pending": "รอตรวจ",
		"approved": "อนุมัติ",
		"rejected": "ส่งกลับ",
		"superseded": "ถูกแทนที่แล้ว",
		"disabled": "ปิดใช้งาน",
		"archived": "เก็บถาวร",
		"ok": "สำเร็จ"
	},
	bulk: {
		"suspend": "ระงับบัญชี",
		"unpublish": "ยกเลิกการเผยแพร่",
		"archive": "เก็บเข้าคลัง",
		"disablePromotion": "ปิดโปรโมชั่น",
		"disableImages": "ปิดใช้งานรูปภาพ"
	},
	title: "ศูนย์ผู้ดูแล SocialOne",
	subtitle: "จัดการธุรกิจ · Local / Test Wallet",
	navigation: "เมนู Admin Center",
	openManager: "เปิดเครื่องมือจัดการ",
	review24Social: "ตรวจสอบบริการ 24Social",
	create: "สร้างรายการ",
	exportCsv: "ส่งออก CSV",
	imported: "นำเข้าฐานข้อมูลแล้ว",
	notImported: "กำลังรอนำเข้าฐานข้อมูล",
	chooseAuthorizedMenu: "เลือกเมนูที่คุณมีสิทธิ์เพื่อเริ่มต้น",
	search: "ค้นหา",
	all: "ทั้งหมด",
	sortBy: "เรียงตาม",
	order: "ลำดับ",
	ascending: "เรียงจากน้อยไปมาก",
	descending: "เรียงจากมากไปน้อย",
	loading: "กำลังโหลดรายการ…",
	empty: "ไม่พบรายการ",
	select: "เลือก",
	actions: "ดำเนินการ",
	open: "เปิด",
	itemCount: "รายการ",
	page: "หน้า",
	itemsPerPage: "รายการต่อหน้า",
	previous: "ก่อนหน้า",
	next: "ถัดไป",
	scheduleLocal: "ตั้งเวลาเผยแพร่ตามเวลาท้องถิ่น",
	submitDraft: "ส่งฉบับร่างเพื่อตรวจ",
	draftChanged: "ฉบับร่างปัจจุบันต่างจากฉบับที่ส่งตรวจ",
	imagePreview: "ตัวอย่างรูป",
	approvePublish: "อนุมัติการเผยแพร่",
	returnDraft: "ส่งกลับฉบับร่าง",
	saved: "บันทึกแล้ว",
	requeued: "เพิ่มกลับเข้าคิวแล้ว",
	refreshPartial: "บันทึกการเปลี่ยนแปลงแล้ว แต่ไม่สามารถปรับปรุงรายการได้",
	retryRefresh: "ลองปรับปรุงรายการอีกครั้ง",
	monitor: {
		"title": "ตรวจสอบระบบ",
		"refresh": "ตรวจอีกครั้ง",
		"loading": "กำลังตรวจสอบสถานะระบบ…",
		"error": "โหลดสถานะระบบไม่ได้",
		"denied": "บัญชีนี้ไม่มีสิทธิ์ดูสถานะระบบ",
		"empty": "ระบบไม่ได้ส่งผลการตรวจสอบกลับมา",
		"degraded": "พบปัญหาในบางรายการที่ตรวจสอบ",
		"success": "ไม่พบปัญหาในรายการที่ตรวจสอบ",
		"component": "ส่วนประกอบ",
		"source": "แหล่งข้อมูล",
		"checkedAt": "เวลาที่ตรวจสอบ",
		"details": "รายละเอียด",
		"components": {
			"celery_queue": "คิวเริ่มต้นของ Celery",
			"notification_outbox": "คิวแจ้งเตือนในฐานข้อมูล",
			"provider_schedules": "กำหนดการซิงก์ผู้ให้บริการ",
			"celery_worker": "ตัวประมวลผลงาน Celery",
			"ssr": "ตัวเรนเดอร์ฝั่งเซิร์ฟเวอร์",
			"frontend": "หน้าเว็บในเบราว์เซอร์",
			"fastapi": "FastAPI",
			"postgresql": "PostgreSQL",
			"redis": "Redis",
			"celery_beat": "Celery Beat",
			"nginx": "NGINX"
		},
		"status": {
			"OK": "ปกติ",
			"DEGRADED": "พบปัญหา",
			"UNAVAILABLE": "ไม่พร้อมใช้งาน",
			"NOT_CHECKED": "ไม่ได้ตรวจสอบ"
		},
		"reasons": {
			"not_configured": "ยังไม่ได้กำหนดค่า Redis",
			"probe_failed": "ตรวจสอบไม่สำเร็จ",
			"broker_unavailable": "เชื่อมต่อ Redis ไม่ได้",
			"schema_mismatch": "รุ่นฐานข้อมูลต่างจากรุ่นที่แอปนี้ใช้",
			"import_incomplete": "การนำเข้าฐานข้อมูลยังไม่สมบูรณ์",
			"recorded_failures": "พบงานล้มเหลวในบันทึก",
			"not_observable": "API นี้ตรวจสอบโดยตรงไม่ได้"
		},
		"sources": {
			"api_request": "คำขอ API ปัจจุบัน",
			"database_metadata": "ข้อมูลโครงสร้างฐานข้อมูล"
		},
		"counts": {
			"pending": "รอดำเนินการ",
			"failed": "ล้มเหลว",
			"enabled": "เปิดใช้",
			"due": "ถึงกำหนด",
			"waiting": "อยู่ในคิว"
		}
	},
	metrics: {
		"audit": "กิจกรรมระบบ",
		"customers": "ลูกค้าที่เปิดใช้งาน",
		"catalog": "สินค้าที่เผยแพร่",
		"payments": "รายการชำระเงินใน Sandbox",
		"sales": "ยอดขายสุทธิของร้านสินค้าดิจิทัล (ทดสอบ)",
		"support": "คำขอช่วยเหลือที่เปิดอยู่"
	},
	securityCenter: {
		"menu": "ศูนย์ความปลอดภัย",
		"title": "ศูนย์ความปลอดภัย",
		"description": "ประวัติการเข้าสู่ระบบและเหตุการณ์ความปลอดภัยล่าสุด โดยไม่แสดงข้อมูลบัญชีหรือข้อมูลรับรอง",
		"loading": "กำลังโหลดประวัติความปลอดภัย…",
		"empty": "ไม่พบเหตุการณ์ความปลอดภัย",
		"denied": "คุณไม่มีสิทธิ์ดูประวัติความปลอดภัย",
		"event": "เหตุการณ์",
		"outcome": "ผลลัพธ์",
		"time": "เวลา",
		"login": "เข้าสู่ระบบ",
		"success": "สำเร็จ",
		"failure": "ไม่สำเร็จ"
	},
	analytics: {
		"intro": "จำนวนคำสั่งซื้อและรายการที่ทำสำเร็จจากข้อมูลคำสั่งซื้อภายในระบบ",
		"startDate": "วันที่เริ่มต้น",
		"endDate": "วันที่สิ้นสุด",
		"market": "ตลาด",
		"compare": "เปรียบเทียบกับช่วงอื่น",
		"comparisonStart": "วันเริ่มช่วงเปรียบเทียบ",
		"comparisonEnd": "วันสิ้นสุดช่วงเปรียบเทียบ",
		"apply": "แสดงรายงาน",
		"sourceClass": "ประเภทแหล่งข้อมูล",
		"simulatedNotice": "ข้อมูลคำสั่งซื้อจำลอง ไม่ใช่รายได้จริง",
		"fixtureNotice": "ข้อมูลชุดทดสอบ QA ไม่ใช่รายได้จริง.",
		"scopeNotice": "รายงานนี้แสดงจำนวนคำสั่งซื้อเท่านั้น รายงานการเงินมีให้เจ้าหน้าที่ที่ได้รับสิทธิ์เท่านั้น",
		"statusSemantics": "สถานะเป็นสถานะปัจจุบันของคำสั่งซื้อที่สร้างในช่วงวันที่เลือก",
		"totalOrders": "คำสั่งซื้อทั้งหมด",
		"comparisonTotal": "คำสั่งซื้อช่วงเปรียบเทียบ",
		"orders": "คำสั่งซื้อ",
		"completedOrders": "สำเร็จ",
		"cancelledOrders": "ยกเลิก",
		"comparisonOrders": "คำสั่งซื้อช่วงเปรียบเทียบ",
		"comparisonCompleted": "สำเร็จช่วงเปรียบเทียบ",
		"comparisonCancelled": "ยกเลิกช่วงเปรียบเทียบ",
		"details": "รายละเอียด",
		"showDetails": "แสดงรายการยอดนิยม",
		"hideDetails": "ซ่อนรายการยอดนิยม",
		"popularItems": "รายการที่ทำสำเร็จสูงสุด",
		"noItems": "ไม่มีรายการที่สำเร็จในตลาดและช่วงเวลานี้",
		"unavailable": "ตัวชี้วัดที่ยังไม่มีข้อมูล",
		"unavailableReason": "ยังไม่มีแหล่งข้อมูลที่ตรวจสอบได้สำหรับตัวชี้วัดเหล่านี้ การไม่มีข้อมูลหมายถึงไม่ทราบ ไม่ใช่ศูนย์",
		"excludedSources": "ไม่นับคำสั่งซื้อร้านค้าดิจิทัล เนื่องจากระเบียนยังไม่มีการจัดประเภทแหล่งที่มาที่ตรวจสอบแล้ว",
		"empty": "ไม่มีข้อมูลคำสั่งซื้อในช่วงนี้",
		"invalidRange": "เลือกช่วงวันที่ให้ถูกต้อง",
		"invalidComparisonRange": "เลือกช่วงวันที่เปรียบเทียบให้ถูกต้อง",
		"rangeLimit": "แต่ละช่วงเลือกได้ไม่เกิน 366 วัน",
		"exportCsv": "ส่งออกรายงาน CSV",
		"exporting": "กำลังเตรียม CSV…",
		"exported": "ดาวน์โหลด CSV แล้ว",
		"tableLabel": "สรุปคำสั่งซื้อตามตลาด",
		"financialReportLink": "เปิดรายงานการเงิน",
		"markets": {
			"all": "ทุกตลาด",
			"game": "เกม",
			"social": "บริการโซเชียล",
			"shop": "ร้านค้าดิจิทัล"
		},
		"metrics": {
			"customerGrowth": "การเติบโตของลูกค้า",
			"activeCustomers": "ลูกค้าที่ใช้งาน",
			"searchKeywords": "คำค้นหา",
			"conversionFunnel": "ลำดับขั้นการซื้อ",
			"failedCheckoutEvents": "เหตุการณ์ชำระเงินไม่สำเร็จ",
			"contentPerformance": "ยอดเข้าชมและผลลัพธ์เนื้อหา",
			"affiliateClicks": "คลิกลิงก์ Affiliate",
			"confirmedAffiliateConversions": "ยอดสั่งซื้อ Affiliate ที่ Provider ยืนยัน",
			"affiliateCommission": "ค่าคอมมิชชันที่ยืนยันแล้ว",
			"shopOrderMetrics": "ตัวชี้วัดคำสั่งซื้อร้านค้าดิจิทัล"
		},
		"loading": "กำลังโหลดรายงาน…"
	}
};
var adminMarket_default = {
	"001": "จัดการแค็ตตาล็อก ข้อมูลสินค้า และการเผยแพร่ · Local / Test Wallet",
	"002": "หมวดงานผู้ดูแล",
	"003": "สินค้าและสต็อก",
	"004": "ข่าวและเนื้อหา",
	"005": "การเงินทดสอบ",
	"006": "สิทธิ์และการเผยแพร่ตรวจสอบจากระบบ",
	"007": "ตั้งค่าแล้ว",
	"008": "ยังไม่ได้ตั้งค่า",
	"009": "อ่าน API",
	"010": "Sync ทุก",
	"011": "นาที",
	"012": "คำสั่งซื้อใช้ Test Wallet · การส่งคำสั่งซื้อจริงปิดอยู่",
	"013": "เกม /",
	"014": "Sync แค็ตตาล็อก",
	"015": "อ่าน Balance",
	"016": "รีเฟรชผล Sync",
	"017": "บัญชีนี้ไม่มีสิทธิ์จัดการร้านหรือเนื้อหา",
	"018": "สินค้าใหม่",
	"019": "คงเหลือ",
	"020": "ชื่อสินค้า",
	"021": "รายละเอียด",
	"022": "เงื่อนไขรับประกัน",
	"023": "หลักฐานสิทธิ์ขายต่อ (ภายใน)",
	"024": "ราคาขาย (สตางค์)",
	"025": "ต้นทุน (สตางค์)",
	"026": "ฉบับร่าง",
	"027": "เก็บถาวร",
	"028": "แนะนำบนหน้าร้าน",
	"029": "ยืนยันสินค้าจริงและสิทธิ์จำหน่ายก่อนเผยแพร่",
	"030": "บันทึกสินค้า",
	"031": "เพิ่มรหัสทดลองสินค้า",
	"032": "(หนึ่งรหัสต่อบรรทัด สูงสุด 50)",
	"033": "เพิ่มรหัสเข้าสต็อก",
	"034": "เนื้อหาและการเผยแพร่",
	"035": "บทความใหม่",
	"036": "หัวข้อ",
	"037": "แหล่งข้อมูล",
	"038": "สรุป",
	"039": "เนื้อหา",
	"040": "เริ่มกิจกรรม",
	"041": "สิ้นสุดกิจกรรม",
	"042": "ตั้งเวลา",
	"043": "เผยแพร่ทันที",
	"044": "เผยแพร่ตามเวลาท้องถิ่น",
	"045": "ยืนยันว่าเป็นข้อมูลจริง ไม่ใช่ Fixture",
	"046": "ตรวจสอบแหล่งข้อมูลแล้ว",
	"047": "ตัวอย่าง",
	"048": "บันทึกเนื้อหา",
	"049": "คำร้องช่วยเหลือ",
	"050": "ยังไม่มีคำร้อง",
	"051": "รอการตอบกลับ",
	"052": "ปิดคำร้องแล้ว",
	"053": "คำตอบ",
	"054": "ส่งคำตอบและปิดคำร้อง",
	"055": "ตอบคำร้อง",
	tabSeo: "SEO และภาษา",
	tabProviders: "ผู้ให้บริการและราคา",
	tabAssets: "คลังสื่อ",
	tabSupport: "ฝ่ายช่วยเหลือ"
};
var affiliateAdmin_default = {
	title: "ศูนย์จัดการ Affiliate",
	subtitle: "จัดการรายการ Affiliate การตรวจทาน และการเผยแพร่",
	access: "ต้องมีสิทธิ์แค็ตตาล็อก",
	offers: "ข้อเสนอ",
	queue: "คิวตรวจทาน",
	newOffer: "เพิ่มข้อเสนอ",
	edit: "แก้ไข",
	type: "ประเภทข้อเสนอ",
	gear: "อุปกรณ์เกมมิ่ง",
	membership: "สมาชิกดิจิทัล",
	provider: "ผู้ให้บริการ",
	providerId: "รหัสผู้ให้บริการ",
	name: "ชื่อ",
	category: "หมวดหมู่",
	brand: "แบรนด์",
	merchant: "ร้านค้า",
	description: "รายละเอียด",
	price: "ราคาปัจจุบัน",
	currency: "สกุลเงิน",
	original: "ราคาเดิม",
	discount: "ส่วนลด",
	availability: "สถานะสินค้า",
	available: "มีจำหน่าย",
	limited: "มีจำกัด",
	unavailable: "ไม่มีจำหน่าย",
	unknown: "ไม่ทราบ",
	availabilityChecked: "เวลาตรวจสอบสถานะสินค้า",
	region: "ภูมิภาค",
	platforms: "แพลตฟอร์ม",
	specs: "ข้อมูลจำเพาะ",
	features: "คุณสมบัติ",
	period: "ระยะเวลาสมาชิก",
	renewal: "เงื่อนไขต่ออายุ",
	cancellation: "ข้อมูลการยกเลิก",
	sourceName: "ชื่อแหล่งข้อมูล",
	sourceUrl: "URL แหล่งข้อมูล",
	lastUpdated: "อัปเดตล่าสุด",
	destination: "URL ปลายทาง Affiliate",
	image: "รูปสินค้า/บริการ",
	rightsNote: "หมายเหตุสิทธิ์การใช้ภาพ",
	rightsUrl: "URL หลักฐานสิทธิ์",
	rightsChecked: "เวลาตรวจสอบสิทธิ์",
	rightsExpires: "วันหมดอายุสิทธิ์",
	save: "บันทึก",
	create: "สร้างข้อเสนอ",
	submit: "ส่งตรวจ",
	archive: "เก็บข้อเสนอถาวร",
	status: "สถานะ",
	stateDraft: "ฉบับร่าง",
	statePublished: "เผยแพร่แล้ว",
	stateArchived: "เก็บถาวร",
	noOffers: "ยังไม่มีข้อเสนอ Affiliate",
	noReviews: "ไม่มีรายการรอตรวจ",
	review: "ตรวจข้อเสนอ",
	approve: "อนุมัติ",
	reject: "ปฏิเสธ",
	reason: "เหตุผลการตัดสิน",
	selfBlock: "ผู้ส่งคำขออนุมัติรายการของตนเองไม่ได้",
	changed: "ข้อเสนอเปลี่ยนหลังส่งตรวจ กรุณารีเฟรชและตรวจฉบับปัจจุบัน",
	refresh: "รีเฟรช",
	required: "จำเป็นต้องระบุ",
	priceCurrencyRequired: "ต้องระบุราคาและสกุลเงินพร้อมกัน",
	availabilityTimeRequired: "ต้องระบุเวลาที่ตรวจสอบสถานะสินค้า",
	imageRightsRequired: "ต้องมีหลักฐานและการตรวจสอบสิทธิ์ภาพ",
	saved: "บันทึกแล้ว",
	submitted: "ส่งตรวจแล้ว",
	decided: "บันทึกผลการตัดสินแล้ว",
	archived: "เก็บข้อเสนอถาวรแล้ว",
	imageRightsHelp: "ระบุเจ้าของ แหล่งที่มา สิทธิ์การใช้ พื้นที่อนุญาต และเงื่อนไขของภาพนี้",
	sourceEvidence: "ระบุหลักฐานแหล่งข้อมูลที่ได้รับอนุญาตและเงื่อนไขข้อเสนอ",
	linkPolicy: "นโยบายโดเมน",
	linkAllowed: "อนุญาต",
	linkBlocked: "บล็อก",
	linkUnchecked: "ยังไม่ได้ตรวจสอบ",
	linkScope: "ตรวจสอบข้อเสนอล่าสุดได้สูงสุด 200 รายการ ผลการตรวจตามนโยบายโดเมนไม่ได้ยืนยันว่าเว็บไซต์เปิดใช้งานได้",
	cancel: "ยกเลิก"
};
var affiliateMarketplace_default = {
	faq: {
		"heading": "คำถามที่พบบ่อย",
		"price": {
			"question": "ตรวจสอบราคาสุดท้ายและสถานะพร้อมขายได้ที่ไหน?",
			"answer": "ตรวจสอบที่เว็บไซต์ของร้านค้าหรือผู้ให้บริการก่อนซื้อหรือสมัครสมาชิก หากหน้านี้แสดงราคา ราคานั้นคือราคาล่าสุดที่ได้รับจากแหล่งข้อมูล"
		},
		"gear": {
			"question": "เปรียบเทียบอุปกรณ์เกมมิ่งอย่างไร?",
			"answer": "กรองตามหมวดหมู่แล้วเพิ่มข้อเสนอที่สนใจลงในรายการเปรียบเทียบ ตรวจสอบแพลตฟอร์มและสเปกที่ระบุกับอุปกรณ์ที่คุณใช้ จากนั้นยืนยันความเข้ากันได้กับร้านค้า"
		},
		"membership": {
			"question": "ควรตรวจสอบอะไรบ้างก่อนสมัครสมาชิก?",
			"answer": "อ่านระยะเวลาสมาชิก เงื่อนไขการต่ออายุ และวิธียกเลิกเมื่อมีข้อมูลระบุไว้ จากนั้นตรวจสอบเงื่อนไขปัจจุบันและดูว่าแพ็กเกจเปิดให้สมัครในภูมิภาคของคุณหรือไม่กับผู้ให้บริการ"
		}
	},
	eyebrow: "SOCIALONE · ตลาด Affiliate",
	titleGear: "อุปกรณ์เกมมิ่ง",
	titleMembership: "สมาชิกและบริการดิจิทัล",
	intro: "เปรียบเทียบข้อเสนอที่ตรวจสอบแหล่งข้อมูลแล้ว และไปยังผู้ให้บริการเพื่อดูเงื่อนไขล่าสุด",
	search: "ค้นหาข้อเสนอ",
	category: "หมวดหมู่",
	all: "ทุกหมวดหมู่",
	loading: "กำลังโหลดข้อเสนอที่ตรวจสอบแหล่งข้อมูลแล้ว…",
	emptyTitle: "ยังไม่มีข้อเสนอที่ตรวจสอบแหล่งข้อมูลแล้ว",
	empty: "รายการจะแสดงเมื่อมีแหล่งข้อมูลที่ได้รับอนุญาตและผ่านการตรวจเผยแพร่แล้ว ขณะนี้ไม่มีสินค้าและราคาตัวอย่าง",
	noMatches: "ไม่พบข้อเสนอที่ตรงกับตัวกรอง",
	disclosureTitle: "การเปิดเผยลิงก์แนะนำ",
	disclosure: "SocialOne อาจได้รับค่าคอมมิชชันจากลิงก์แนะนำที่เข้าเงื่อนไข ราคาและข้อกำหนดสุดท้ายเป็นไปตามผู้ให้บริการ",
	details: "รายละเอียดข้อเสนอ",
	price: "ราคาที่แหล่งข้อมูลรายงานล่าสุด",
	priceDisclaimer: "ราคาและสถานะสินค้าสุดท้ายกำหนดโดยผู้ให้บริการ",
	updated: "ตรวจสอบแหล่งข้อมูล",
	provider: "ผู้ให้บริการ",
	period: "ระยะเวลาสมาชิก",
	renewal: "เงื่อนไขต่ออายุ",
	cancellation: "การยกเลิก",
	source: "แหล่งข้อมูล",
	viewMerchant: "ดูข้อเสนอที่ร้านค้า",
	viewProvider: "ดูข้อเสนอที่ผู้ให้บริการ",
	destinationUnavailable: "ลิงก์ออกยังไม่พร้อมใช้งานหรือยังไม่ได้รับการยืนยัน",
	error: "โหลดข้อเสนอที่ตรวจสอบแหล่งข้อมูลแล้วไม่สำเร็จ กรุณาลองใหม่ภายหลัง",
	filters: {
		"brand": "แบรนด์",
		"merchant": "ร้านค้า",
		"minPrice": "ราคาต่ำสุด",
		"maxPrice": "ราคาสูงสุด",
		"platform": "แพลตฟอร์ม",
		"specification": "สเปก",
		"specificationValue": "ค่าของสเปก",
		"availableOnly": "แสดงเฉพาะสินค้าที่มีจำหน่าย",
		"sort": "เรียงลำดับ",
		"latest": "ใหม่ล่าสุด",
		"priceAsc": "ราคาต่ำไปสูง",
		"priceDesc": "ราคาสูงไปต่ำ",
		"chooseCurrency": "เลือกสกุลเงินก่อนกรองหรือเรียงตามราคาเมื่อมีหลายสกุลเงิน",
		"clear": "ล้างตัวกรอง",
		"results": "ผลลัพธ์"
	},
	comparison: {
		"add": "เพิ่มเพื่อเปรียบเทียบ",
		"remove": "นำออกจากรายการเปรียบเทียบ",
		"heading": "เปรียบเทียบข้อเสนอ",
		"selectedCount": "เลือกแล้ว {count} รายการ",
		"limit": "เปรียบเทียบได้สูงสุด {count} รายการ",
		"clear": "ล้างรายการเปรียบเทียบ",
		"offer": "ข้อเสนอ",
		"category": "หมวดหมู่",
		"brand": "แบรนด์",
		"merchant": "ร้านค้า",
		"price": "ราคา",
		"currency": "สกุลเงิน",
		"region": "ภูมิภาค",
		"platforms": "แพลตฟอร์มที่รองรับ",
		"subscriptionPeriod": "ระยะเวลาสมาชิก",
		"features": "คุณสมบัติ",
		"renewal": "เงื่อนไขต่ออายุ",
		"cancellation": "การยกเลิก",
		"availability": "สถานะสินค้า",
		"empty": "เลือกข้อเสนอเพื่อเริ่มเปรียบเทียบ"
	},
	categories: {
		"gear_mouse": "เมาส์เกมมิ่ง",
		"gear_keyboard": "คีย์บอร์ดเกมมิ่ง",
		"gear_headset": "เฮดเซ็ตเกมมิ่ง",
		"gear_controller": "คอนโทรลเลอร์เกม",
		"gear_monitor": "จอเกมมิ่ง",
		"gear_pc": "คอมพิวเตอร์เกมมิ่ง",
		"gear_laptop": "แล็ปท็อปเกมมิ่ง",
		"gear_chair": "เก้าอี้เกมมิ่ง",
		"gear_streaming": "อุปกรณ์สตรีมมิง",
		"gear_accessories": "อุปกรณ์เสริมเกมมิ่ง",
		"gear_components": "ชิ้นส่วนคอมพิวเตอร์",
		"membership_gaming": "สมาชิกเกม",
		"membership_console": "สมาชิกคอนโซล",
		"membership_cloud": "เกมบนคลาวด์",
		"membership_community": "สมาชิกชุมชน",
		"membership_licenses": "ไลเซนส์ซอฟต์แวร์",
		"membership_productivity": "เครื่องมือเพิ่มประสิทธิภาพ",
		"membership_design": "เครื่องมือออกแบบ",
		"membership_creator": "เครื่องมือครีเอเตอร์",
		"membership_streaming": "เครื่องมือสตรีมมิง",
		"membership_video": "ซอฟต์แวร์ตัดต่อวิดีโอ"
	}
};
var app_default = {
	"001": "QA · แค็ตตาล็อกและข้อมูลตัวอย่าง · ไม่มีธุรกรรมจริง",
	"002": "ค้นหาเกม ข่าว และสินค้า",
	"003": "ค้นหาเกมและสินค้า",
	"004": "คำร้องของฉัน",
	"005": "จัดการระบบเพิ่มเติม",
	"006": "ทุกโลกที่คุณเล่น เชื่อมต่อได้ในที่เดียว",
	"007": "สภาพแวดล้อม Local · Test Wallet เท่านั้น",
	"008": "ยังไม่เปิดรับเงินจริงหรือส่งคำสั่งซื้อ Provider จริง",
	"009": "ค้นพบ",
	"010": "ติดตามเกม",
	"011": "เราพร้อมช่วยคุณ",
	"012": "ติดต่อฝ่ายสนับสนุน",
	"013": "นโยบายบริการและความช่วยเหลือ",
	"014": "เกี่ยวกับเรา",
	"015": "คำถามที่พบบ่อย",
	"016": "ฐานความรู้",
	"017": "ตั้งค่าคุกกี้",
	paymentUnavailable: "ขณะนี้ยังไม่มีช่องทางชำระเงินหรือเติมเงินที่เปิดให้บริการ"
};
// src/locales/th/assetManager.json
var assetManager_default = {
	"001": "จัดการภาพและสิทธิ์ใช้งาน",
	"002": "รายการ",
	"003": "ภาพจาก API เป็นรายการรอตรวจสอบ หน้าร้านใช้เฉพาะภาพที่อนุมัติแล้ว ปัจจุบันรองรับ URL จาก 24term/CDN โดยไม่ดึงไฟล์จาก URL ใด ๆ บน Server",
	"004": "ค้นหาภาพ",
	"005": "ชื่อหรือรหัสรายการ",
	"006": "เกม",
	"007": "สินค้า",
	"008": "ข่าว/สกิน/กิจกรรม",
	"009": "รหัสรายการ",
	"010": "ตำแหน่ง",
	"011": "สถานะภาพ",
	"012": "รอตรวจสิทธิ์",
	"013": "อนุมัติใช้งาน",
	"014": "ปิดใช้งาน",
	"015": "ข้อความแทนภาพ",
	"016": "แหล่งที่มา / สิทธิ์",
	"017": "หลักฐานอนุญาตใช้ภาพ",
	"018": "บันทึกการตรวจภาพ",
	"019": "อัปโหลดภาพ",
	"020": "กำลังอัปโหลด…",
	"021": "อัปโหลดภาพเพื่อรอตรวจแล้ว",
	"022": "อัปโหลดไม่สำเร็จ ลองอีกครั้ง"
};
var businessPages_default = {
	"001": "นโยบายและข้อมูลธุรกิจ",
	"002": "ฉบับรอตรวจทาน",
	"003": "คำแปลนี้ช่วยให้อ่านได้สะดวก แต่ข้อมูลธุรกิจและกฎหมายยังรอการตรวจทานและเผยแพร่",
	"004": "เปิดคำร้องของฉัน",
	"005": "เข้าสู่ระบบเพื่อส่งคำร้อง",
	"006": "เปิดคิวคำร้อง",
	"007": "การตั้งค่าของเบราว์เซอร์นี้",
	"008": "จำเป็น",
	"009": "คุกกี้สำหรับเซสชันบัญชีและข้อมูลที่จดจำตัวเลือกในหน้านี้",
	"010": "จดจำภาษาและธีมในเบราว์เซอร์นี้",
	"011": "ขณะนี้ไม่มีการเปิดใช้ระบบวิเคราะห์การใช้งานหรือโฆษณาบนบริการนี้",
	"012": "บันทึกการตั้งค่า",
	saveSuccess: "บันทึกตัวเลือกภาษาและธีมในเบราว์เซอร์นี้แล้ว",
	saveFailure: "เบราว์เซอร์นี้ไม่อนุญาตให้บันทึกตัวเลือก",
	page: {
		"about": {
			"title": "เกี่ยวกับ SocialOne",
			"description": "SocialOne รวบรวมตลาดเติมเกม บริการโซเชียล ตลาดไอดีเกม อุปกรณ์เกมมิ่ง และสมาชิกดิจิทัล รายการจะแสดงเมื่อผ่านการตรวจสอบแหล่งข้อมูลและสิทธิ์แล้ว",
			"pending": "ยังต้องยืนยันผู้ประกอบการตามกฎหมาย รูปแบบธุรกิจ ประเทศที่ให้บริการ ที่อยู่ และข้อมูลทะเบียนก่อนเผยแพร่"
		},
		"contact": {
			"title": "ติดต่อเรา",
			"description": "ลูกค้าที่เข้าสู่ระบบสามารถส่งคำร้องผ่านหน้าช่วยเหลือและติดตามการสนทนาในบัญชีได้",
			"pending": "ยังต้องยืนยันช่องทางสำหรับผู้ที่เข้าสู่ระบบไม่ได้ ช่องทางร้องเรียนและใช้สิทธิข้อมูลส่วนบุคคล รวมถึงเวลาทำการ"
		},
		"terms": {
			"title": "ข้อกำหนดการให้บริการ",
			"description": "ข้อกำหนดฉบับเผยแพร่จะจัดทำหลังยืนยันคู่สัญญา ขอบเขตบริการ และเงื่อนไขที่ใช้กับแต่ละรายการ",
			"pending": "ยังต้องยืนยันคู่สัญญา ขอบเขตที่เปิดให้บริการ ขั้นตอนรับคำสั่งซื้อ การระงับบัญชี และการระงับข้อพิพาท"
		},
		"privacy": {
			"title": "นโยบายความเป็นส่วนตัว",
			"description": "รายละเอียดเกี่ยวกับการประมวลผลข้อมูลและสิทธิของเจ้าของข้อมูลอยู่ระหว่างการตรวจทาน",
			"pending": "ยังต้องยืนยันผู้ควบคุมข้อมูล ช่องทางใช้สิทธิ วัตถุประสงค์และฐานกฎหมาย ผู้รับข้อมูล การโอนข้อมูล ระยะเก็บรักษา และขั้นตอนลบข้อมูล"
		},
		"cookies": {
			"title": "คุกกี้และตัวเลือกในเบราว์เซอร์",
			"description": "คุกกี้เซสชันใช้สำหรับสถานะบัญชี คุณเลือกให้เบราว์เซอร์จดจำภาษาและธีมได้ ตัวเลือกนี้บันทึกไว้ในเบราว์เซอร์ที่ใช้งาน",
			"pending": "ยังต้องตรวจรายการคุกกี้และผู้ให้บริการของระบบก่อนเผยแพร่"
		},
		"refunds": {
			"title": "นโยบายคืนเงิน",
			"description": "นโยบายและขั้นตอนคืนเงินฉบับเผยแพร่ยังไม่พร้อมใช้งาน",
			"pending": "ยังต้องยืนยันสิทธิและข้อยกเว้นตามประเภทสินค้า วิธีใช้สิทธิ กำหนดคืนเงิน ช่องทางคืนเงิน และการจัดการรหัสที่เปิดดูหรือใช้แล้ว"
		},
		"warranty": {
			"title": "นโยบายการรับประกัน",
			"description": "เงื่อนไขการรับประกันฉบับเผยแพร่ยังไม่พร้อมใช้งาน",
			"pending": "ยังต้องยืนยันเงื่อนไขรายสินค้า หลักฐานที่ใช้ ระยะรับประกัน และวิธีเปลี่ยนหรือเยียวยารายการที่มีปัญหา"
		},
		"payments": {
			"title": "เงื่อนไขการชำระเงิน",
			"description": "ยังไม่มีการยืนยันช่องทางชำระเงินจริงและผู้รับชำระเงินสำหรับการเผยแพร่บริการ",
			"pending": "ยังต้องยืนยันผู้รับชำระ ช่องทางและสกุลเงินจริง ค่าธรรมเนียม ภาษี เอกสารรับเงิน การตรวจรายการซ้ำ และสถานะทางกฎหมายของกระเป๋าเงิน"
		},
		"gameCodeDelivery": {
			"title": "นโยบายการจัดส่งรหัสเกม",
			"description": "ข้อมูลการจัดส่งจะเผยแพร่เมื่อมีแหล่งสินค้า สิทธิจำหน่าย และขั้นตอนส่งมอบที่ตรวจสอบแล้ว",
			"pending": "ยังต้องยืนยันแหล่งและสิทธิจำหน่าย ช่องทางและกรอบเวลาส่งมอบ ข้อจำกัดของผู้ให้บริการ และวิธีแก้กรณีส่งช้า รหัสผิด หรือรหัสใช้แล้ว"
		}
	}
};
var common_default = {
	home: "หน้าแรก",
	games: "เติมเกม",
	services: "โซเชียลมีเดีย",
	shop: "ร้านรหัสเกม",
	promotions: "โปรโมชั่น",
	news: "ข่าวสาร",
	skins: "สกินและกิจกรรม",
	events: "ปฏิทินกิจกรรม",
	help: "ช่วยเหลือ",
	account: "บัญชีของฉัน",
	login: "เข้าสู่ระบบ",
	logout: "ออกจากระบบ",
	menu: "เมนู",
	search: "ค้นหา",
	all: "ทั้งหมด",
	fromPrice: "เริ่มต้น",
	details: "ดูรายละเอียด",
	testWallet: "กระเป๋าทดลอง",
	chooseLanguage: "เลือกภาษา",
	languageSearch: "ค้นหาภาษา",
	preview: "ตัวอย่างการแปล",
	translationPending: "บางส่วนยังแสดงภาษาต้นฉบับระหว่างรอการแปลที่ตรวจสอบแล้ว",
	close: "ปิด",
	notFound: "ไม่พบหน้า",
	backHome: "กลับหน้าแรก",
	loadError: "เชื่อมต่อไม่สำเร็จ โปรดลองอีกครั้ง",
	headline1: "เติมเกมและช้อป",
	headline2: "ทุกโลกที่คุณเล่น",
	subtitle: "เกมโปรด ไอเทมที่ใช่ และโลกดิจิทัลของคุณ",
	cta: "เลือกเกมของคุณ",
	faq: "คำถามที่พบบ่อย",
	guides: "คู่มือ",
	gameAccountsTitle: "ตลาดไอดีเกม",
	gameAccountsUnavailable: "ยังไม่มีรายการไอดีเกม",
	gameAccountCurrency: "สกุลเงิน",
	gameAccountPagination: "การแบ่งหน้า",
	gameAccountPreviousPage: "หน้าก่อนหน้า",
	gameAccountNextPage: "หน้าถัดไป",
	gameAccountContactOnlyNotice: "ประกาศจะแสดงหลังตรวจสอบความยินยอมของผู้ขาย ความเป็นเจ้าของบัญชี และนโยบายเกมแล้วเท่านั้น โปรดติดต่อผู้ขายโดยตรง SocialOne ไม่รับชำระเงินหรือโอนบัญชี",
	gameAccountLevel: "เลเวล",
	gameAccountSkinCount: "จำนวนสกิน",
	gameAccountContactUnavailable: "ช่องทางติดต่อไม่พร้อมใช้งาน",
	gameAccountSearch: "ค้นหาประกาศ",
	gameAccountGameFilter: "เกม",
	gameAccountRankFilter: "แรงก์",
	gameAccountMinimumPrice: "ราคาต่ำสุด",
	gameAccountMaximumPrice: "ราคาสูงสุด",
	gameAccountMinimumLevel: "เลเวลขั้นต่ำ",
	gameAccountMaximumLevel: "เลเวลสูงสุด",
	gameAccountMinimumSkins: "จำนวนสกินขั้นต่ำ",
	gameAccountMaximumSkins: "จำนวนสกินสูงสุด",
	gameAccountApplyFilters: "ค้นหาประกาศ",
	gameAccountResetFilters: "ล้างตัวกรอง",
	gameAccountContactSeller: "ติดต่อผู้ขาย",
	marketGameAccounts: "ตลาดไอดีเกม",
	marketTopup: "เติมเกม",
	marketMembership: "สมาชิกดิจิทัล",
	marketSocial: "บริการโซเชียล",
	marketGear: "อุปกรณ์เกมมิ่ง",
	pages: "หน้าที่เผยแพร่",
	noPublishedPages: "ยังไม่มีหน้าที่เผยแพร่",
	publishedAnnouncements: "ประกาศและแคมเปญ",
	loadingPage: "กำลังโหลด…",
	publishedSource: "แหล่งที่มา",
	browsePublishedCategory: "ดูเนื้อหาประเภทนี้",
	publishedStart: "เริ่ม",
	publishedEnd: "สิ้นสุด"
};
// src/locales/th/content.json
var content_default = {
	"001": "สำรวจสกินและกิจกรรมจากแหล่งข้อมูลที่ตรวจสอบแล้ว",
	"002": "เงื่อนไขชัดเจน อ้างอิงรายการที่เผยแพร่จริง",
	"003": "ข่าว แพตช์ และประกาศจากแหล่งที่มา",
	"004": "ติดตามเกมเพื่อรับแจ้งเตือนในเว็บไซต์เมื่อสกินหรือกิจกรรมที่ยืนยันแล้วเริ่มขึ้น",
	"005": "สกิน",
	"006": "กิจกรรม",
	"007": "เกมที่ติดตาม",
	"008": "เลิกติดตาม",
	"009": "กำลังโหลด",
	"010": "ยังไม่มีรายการเผยแพร่",
	"011": "ยืนยันแหล่งข้อมูลแล้ว",
	"012": "เริ่ม",
	"013": "สิ้นสุด",
	"014": "อ่านรายละเอียด",
	"015": "ดูแหล่งข้อมูล",
	"016": "ติดตาม",
	"017": "เข้าสู่ระบบเพื่อติดตามเกม"
};
var customer_default = {
	dashboard: "ภาพรวมบัญชี",
	requestFailed: "ดำเนินการนี้ไม่สำเร็จ โปรดลองอีกครั้ง",
	wallet: "กระเป๋าเครดิต",
	deposit: "เติมเครดิต",
	depositUnavailable: "ขณะนี้ยังไม่มีช่องทางชำระเงินหรือเติมเงินที่เปิดให้บริการ",
	cart: "ตะกร้า",
	history: "ประวัติคำสั่งซื้อ",
	payments: "ประวัติการชำระเงิน",
	refunds: "ประวัติการคืนเครดิต",
	purchases: "สินค้าของฉัน",
	membership: "สิทธิประโยชน์สมาชิก",
	wishlist: "รายการโปรด",
	followedGames: "เกมที่ติดตาม",
	notifications: "การแจ้งเตือน",
	support: "คำร้องช่วยเหลือ",
	profile: "โปรไฟล์",
	settings: "ตั้งค่าบัญชี",
	security: "ความปลอดภัย",
	sessions: "เซสชันที่ใช้งาน",
	changePassword: "เปลี่ยนรหัสผ่าน",
	account: "บัญชีของฉัน",
	activity: "รายการล่าสุด",
	announcements: "ประกาศ",
	spent: "ยอดใช้จ่ายสุทธิ",
	orders: "คำสั่งซื้อ",
	unread: "ยังไม่อ่าน",
	loading: "กำลังโหลด",
	empty: "ยังไม่มีรายการ",
	retry: "ลองอีกครั้ง",
	all: "ทั้งหมด",
	type: "ประเภท",
	status: "สถานะ",
	search: "ค้นหาด้วยชื่อหรือเลขอ้างอิง",
	start: "ตั้งแต่วันที่",
	end: "ถึงวันที่",
	filter: "ค้นหาและกรอง",
	clear: "ล้างตัวกรอง",
	csv: "ดาวน์โหลดใบสรุป CSV",
	previous: "ก่อนหน้า",
	next: "ถัดไป",
	details: "ดูสถานะและรายละเอียด",
	game: "เติมเกม",
	social: "บริการดิจิทัล",
	shop: "สินค้าดิจิทัล",
	pending: "รอดำเนินการ",
	processing: "กำลังดำเนินการ",
	completed: "สำเร็จ",
	success: "สำเร็จ",
	cancelled: "ยกเลิกแล้ว",
	canceled: "ยกเลิกแล้ว",
	delivered: "ส่งมอบแล้ว",
	refunded: "คืนแล้ว",
	paid: "ชำระแล้ว",
	posted: "บันทึกแล้ว",
	expired: "หมดอายุ",
	failed: "ไม่สำเร็จ",
	review: "รอตรวจสอบ",
	creating: "กำลังสร้าง",
	amount: "จำนวน (บาท)",
	testOnly: "เครดิตทดลองบนเครื่อง",
	confirmDeposit: "เติมเครดิตทดลอง",
	saved: "บันทึกแล้ว",
	remove: "นำออก",
	browseShop: "เปิดร้านรหัสเกม",
	browseGames: "เปิดรายการเกม",
	follow: "ติดตาม",
	unfollow: "เลิกติดตาม",
	chooseGame: "เลือกเกม",
	save: "บันทึก",
	name: "ชื่อที่แสดง",
	email: "อีเมล",
	language: "ภาษาของบัญชี",
	currentPassword: "รหัสผ่านปัจจุบัน",
	newPassword: "รหัสผ่านใหม่",
	confirmPassword: "ยืนยันรหัสผ่านใหม่",
	mismatch: "รหัสผ่านที่ยืนยันไม่ตรงกัน",
	passwordChanged: "ตั้งรหัสผ่านใหม่แล้ว กรุณาเข้าสู่ระบบอีกครั้ง",
	sessionCurrent: "เซสชันปัจจุบัน",
	sessionOther: "เซสชันอื่น",
	revoke: "ออกจากเซสชัน",
	revokeOthers: "ออกจากเซสชันอื่นทั้งหมด",
	sessionsRefreshFailed: "ยังโหลดรายการเซสชันล่าสุดไม่ได้ กรุณาโหลดรายการอีกครั้ง",
	expires: "หมดอายุ {date}",
	securityInfo: "เปลี่ยนรหัสผ่านเพื่อออกจากทุกเซสชัน หรือออกจากเซสชันอื่นทีละรายการ",
	loginHistory: "ประวัติการเข้าสู่ระบบ",
	loginSuccess: "เข้าสู่ระบบสำเร็จ",
	loginFailed: "เข้าสู่ระบบไม่สำเร็จ",
	loginHistoryEmpty: "ยังไม่มีประวัติการเข้าสู่ระบบ",
	loginHistoryFailed: "โหลดประวัติการเข้าสู่ระบบไม่สำเร็จ กรุณาโหลดใหม่",
	recovery: "กู้รหัสผ่าน",
	sendLink: "ส่งลิงก์ตั้งรหัสผ่าน",
	linkSent: "หากมีบัญชีที่ใช้งานอยู่ ระบบจะส่งลิงก์ไปยังอีเมลที่ระบุ",
	setPassword: "ตั้งรหัสผ่านใหม่",
	backToLogin: "กลับไปเข้าสู่ระบบ",
	timeline: "ลำดับสถานะ",
	cancelOrder: "ยกเลิกรายการทดลอง",
	refill: "ขอเติมซ้ำแบบทดลอง",
	refillStatus: "สถานะการเติมซ้ำ",
	cancelledConfirm: "ยืนยันยกเลิกรายการทดลองนี้หรือไม่",
	checkStatus: "ตรวจสถานะล่าสุด",
	supportOrder: "ส่งคำร้องเกี่ยวกับรายการนี้",
	demo_wallet: "กระเป๋าทดลอง",
	demo_topup: "เติมเครดิตทดลอง",
	demo_transfer: "โอนทดลอง",
	test_deposit: "เติมเครดิต Sandbox",
	test_deposit_refund: "คืนรายการเติมเครดิต Sandbox",
	test_reserve: "พักเครดิตทดลอง",
	test_reserve_release: "ปล่อยเครดิตทดลองที่พักไว้",
	order: "ชำระบริการ",
	shop_order: "ชำระสินค้า",
	game_order: "ชำระเติมเกม",
	refund: "คืนเครดิตบริการ",
	shop_refund: "คืนเครดิตสินค้า",
	game_refund: "คืนเครดิตเติมเกม",
	topup: "เติมเครดิต",
	adjustment: "ปรับยอด",
	register: "สมัครสมาชิก",
	login: "เข้าสู่ระบบ",
	logout: "ออกจากระบบ",
	password: "รหัสผ่าน",
	referral: "โค้ดแนะนำเพื่อน (ถ้ามี)",
	checkin: "เช็กอินประจำวัน",
	checkedIn: "เช็กอินวันนี้แล้ว",
	memberDiscount: "ส่วนลดสมาชิก {discount}%",
	activityPoints: "{points} คะแนนกิจกรรม · เช็กอิน {days} วัน",
	pointsPolicy: "คะแนนกิจกรรมใช้แสดงข้อมูลเท่านั้น ไม่มีมูลค่าเป็นเงินและยังแลกเป็นเครดิตไม่ได้",
	referred: "บัญชีที่แนะนำสำเร็จ {count} บัญชี",
	coupon: "คูปอง",
	resultsPage: "หน้า {number}",
	accountOnly: "เข้าสู่ระบบด้วยบัญชีลูกค้าเพื่อเปิดหน้านี้",
	readAll: "อ่านทั้งหมด",
	markRead: "ทำเครื่องหมายว่าอ่านแล้ว",
	warranty: "เงื่อนไขรับประกัน ณ วันที่ซื้อ",
	reveal: "แสดงรหัสที่ซื้อ",
	hide: "ซ่อนรหัส",
	requestRefund: "ขอคืนเครดิต",
	refundRequested: "ส่งคำขอคืนเครดิตแล้ว รอตรวจสอบ",
	reason: "เหตุผล",
	send: "ส่ง",
	preferences: "ตั้งค่าการแจ้งเตือน",
	gameUpdates: "ข่าวเกมที่ติดตาม",
	restock: "สินค้าโปรดกลับเข้าสต็อก",
	subject: "หัวข้อคำร้อง",
	message: "รายละเอียดคำร้อง",
	linkedOrder: "ประเภทคำสั่งซื้อที่เกี่ยวข้อง",
	noOrder: "ไม่ผูกคำสั่งซื้อ",
	orderNumber: "เลขคำสั่งซื้อ",
	createTicket: "สร้างคำร้อง",
	reply: "ตอบในบทสนทนา",
	supportThread: "คำร้องและบทสนทนา",
	openHelp: "เปิดศูนย์ช่วยเหลือ",
	manualCredit: "เพิ่มเครดิตทดลองทันที",
	recoveryUnavailable: "ยังไม่ได้ตั้งค่าระบบส่งอีเมลบนเครื่อง",
	refresh: "โหลดใหม่",
	outOfStock: "สินค้าหมด",
	unavailable: "สินค้าไม่พร้อมจำหน่าย",
	addTarget: "เพิ่ม URL ในชุดคำสั่ง",
	batchTotal: "ยอดรวมทั้งชุด",
	ticketAttachment: "ไฟล์แนบคำร้อง (PNG หรือ JPEG ไม่เกิน 1 MiB)",
	messageAttachment: "ไฟล์แนบข้อความ (PNG หรือ JPEG ไม่เกิน 1 MiB)",
	supportPrivacy: "เก็บรหัสผ่าน รหัสเกมที่ซื้อ และข้อมูลบัตรไว้เป็นส่วนตัว",
	myTickets: "คำร้องของฉัน",
	olderTickets: "โหลดคำร้องก่อนหน้า",
	olderMessages: "โหลดข้อความก่อนหน้า",
	sendMessage: "ส่งข้อความ",
	reopenTicket: "ส่งข้อความและเปิดคำร้องอีกครั้ง",
	downloadFile: "ดาวน์โหลด {name}",
	team: "ทีมงาน",
	customer: "ลูกค้า",
	priority: "ความสำคัญ",
	low: "ต่ำ",
	normal: "ปกติ",
	high: "สูง",
	open: "เปิด",
	in_progress: "กำลังดำเนินการ",
	waiting_customer: "รอข้อมูลจากลูกค้า",
	closed: "ปิดแล้ว",
	ticketSla: "เป้าหมายเวลาช่วยเหลือ (SLA ทดลอง)",
	slaInfo: "นับชั่วโมงต่อเนื่องจากเวลาสร้างคำร้องตามความสำคัญปัจจุบัน",
	first_response: "ตอบครั้งแรก",
	resolution: "ปิดคำร้อง",
	slaPending: "อยู่ในกำหนด",
	overdue: "เกินกำหนด",
	met: "เสร็จในกำหนด",
	late: "เสร็จเกินกำหนด",
	unknown: "ข้อมูลเวลาเดิมไม่ครบ",
	unanswered: "ปิดคำร้องก่อนมีคำตอบ",
	due: "ครบกำหนด",
	achieved: "เสร็จ",
	originalStatus: "สถานะเดิมเมื่อเริ่มบันทึก",
	rateSupport: "ประเมินการช่วยเหลือ",
	satisfaction: "คะแนนความพึงพอใจ",
	feedback: "ข้อเสนอแนะเพิ่มเติม",
	onlyAssignedToMe: "เฉพาะคำร้องที่มอบหมายให้ฉัน",
	supportQueue: "คิวคำร้องช่วยเหลือ",
	assignee: "ผู้รับผิดชอบ",
	unassigned: "ยังไม่มอบหมาย",
	previousAssigneeUnavailable: "ผู้รับผิดชอบเดิมไม่มีสิทธิ์แล้ว",
	saveAssignment: "บันทึกสถานะและการมอบหมาย",
	customerFeedback: "ความคิดเห็นจากลูกค้า",
	ticketAttachmentTypeError: "แนบไฟล์ PNG หรือ JPEG ขนาดไม่เกิน 1 MiB",
	attachmentReadError: "เปิดไฟล์แนบไม่ได้",
	ticketCreated: "สร้างคำร้องแล้ว",
	messageSent: "ส่งข้อความแล้ว",
	ticketSaved: "บันทึกคำร้องแล้ว",
	feedbackSaved: "บันทึกคะแนนแล้ว",
	supportQueueLink: "เปิดคิวคำร้องสำหรับทีมงาน"
};
// src/locales/th/emptyPanel.json
var emptyPanel_default = { "001": "ดูบริการอื่น" };
var errors_default = {
	unauthorized: "กรุณาเข้าสู่ระบบ",
	forbidden: "บัญชีนี้ไม่มีสิทธิ์ทำรายการ",
	rateLimited: "มีคำขอมากเกินไป กรุณาลองใหม่ภายหลัง",
	conflict: "ข้อมูลรายการเปลี่ยนแปลงหรือดำเนินการไม่ได้ กรุณาตรวจสอบแล้วลองอีกครั้ง"
};
var eventCalendar_default = {
	"001": "กำหนดการจากเนื้อหาที่ Admin เผยแพร่ · เวลา Asia/Bangkok",
	"002": "เลือกเดือนกิจกรรม",
	"003": "กำลังโหลดกิจกรรม",
	"004": "ยังไม่มีกิจกรรมที่ระบุเวลาในเดือนนี้",
	"005": "สกินใหม่",
	"006": "กิจกรรมเกม",
	"007": "ตรวจแหล่งข้อมูลแล้ว",
	"008": "Admin ยังไม่ยืนยันแหล่งข้อมูล",
	"009": "ติดตามเกมและรับการเตือนก่อนกิจกรรม",
	yearLabel: "เลือกปี ค.ศ."
};
var financeReport_default = {
	period: {
		"label": "รอบรายงาน",
		"day": "รายวัน",
		"week": "รายสัปดาห์ (จันทร์–อาทิตย์)",
		"month": "รายเดือน",
		"year": "รายปี",
		"custom": "กำหนดเอง"
	},
	date: { "label": "วันที่ในรอบรายงาน" },
	submit: "ดูรายงาน",
	bounds: "ตั้งแต่ {first} ถึงก่อน {next} ตามเวลาไทย (Asia/Bangkok)",
	range: {
		"start": "วันที่เริ่มต้น",
		"end": "วันที่สิ้นสุด",
		"invalid": "กรุณาระบุวันที่เริ่มต้นและสิ้นสุดให้ถูกต้องตามลำดับ",
		"tooLong": "ช่วงรายงานต้องไม่เกิน 366 วัน"
	},
	title: "สมุดบัญชีและการกระทบยอด",
	metrics: {
		"testSales": "ยอดขายทดลอง",
		"testRefunds": "คืนเครดิตทดลอง",
		"testRevenue": "รายได้ทดลองสุทธิ",
		"inventoryCost": "ต้นทุนรหัสที่ส่งมอบ",
		"estimatedTestCost": "ต้นทุนประมาณการ Social และ Game",
		"estimatedTestGrossProfit": "กำไรขั้นต้นทดลองโดยประมาณ",
		"reservedWallet": "เครดิตทดลองที่พักไว้ ณ วันปิดรอบ",
		"actualPayments": "ยอดชำระเงินจริง",
		"actualRefunds": "ยอดคืนเงินจริง",
		"actualProviderCost": "ต้นทุน Provider จริงสุทธิ"
	},
	provider: {
		"balance": "ยอดคงเหลือ {provider}",
		"empty": "ยังไม่มีข้อมูลในรอบนี้"
	},
	stock: {
		"reserve": "พักสต็อก",
		"capture": "ซื้อจากสต็อกที่พัก",
		"release": "ปล่อย",
		"expire": "หมดอายุ"
	},
	anomalies: {
		"title": "รายการผิดปกติทั้งหมดที่ยังตรวจพบ",
		"differences": "Ledger Differences",
		"review": "รอตรวจสอบ",
		"account": "บัญชี #{id}"
	},
	journal: {
		"title": "ธุรกรรมบัญชีคู่ · {count} รายการ",
		"time": "เวลา",
		"accountReference": "บัญชีและเลขอ้างอิง",
		"debit": "เดบิต",
		"credit": "เครดิต",
		"amount": "จำนวน"
	},
	pagination: {
		"previous": "หน้าก่อนหน้า",
		"next": "หน้าถัดไป"
	}
};
// src/locales/th/gameDetail.json
var gameDetail_default = { "001": "ยังไม่มีแพ็กเกจที่เผยแพร่" };
// src/locales/th/games.json
var games_default = {
	"001": "เลือกเกม แพ็กเกจ และตรวจสอบรายการก่อนยืนยันด้วยเครดิตทดลอง",
	"002": "ระบบทดลอง",
	"003": "คำสั่งซื้อจำลองบน Local เท่านั้น ไม่ได้ส่งรายการไปยังผู้ให้บริการ",
	"004": "เกมที่เลือกไม่มีแพ็กเกจที่เผยแพร่ กรุณาเลือกเกมจากรายการ",
	"005": "ดูประวัติ",
	"006": "เลือก",
	"007": "ตรวจสอบรายการ",
	"008": "ยืนยันรายการทดลอง",
	"009": "ยืนยันด้วย TEST WALLET",
	"010": "ขณะนี้ยังไม่สามารถเติมเงินเกมผ่านเว็บไซต์ได้"
};
var help_default = {
	"001": "ศูนย์ช่วยเหลือ SocialOne",
	"002": "ศูนย์ความช่วยเหลือ",
	"003": "ขั้นตอน",
	"004": "เปิดหน้าที่ใช้ในคู่มือนี้",
	"005": "อ่านวิธีทำทีละขั้นตอน",
	"006": "บทความเพิ่มเติม",
	"007": "ติดต่อทีมช่วยเหลือ",
	"008": "จัดการคำร้องใน Admin Center",
	knowledge: "คลังความรู้",
	gameGuides: "คู่มือเกม",
	paymentGuides: "คู่มือการชำระเงิน",
	search: "ค้นหาคำถามหรือคู่มือ",
	noResults: "ไม่พบคำตอบที่ตรงกับคำค้น"
};
// src/locales/th/myMarket.json
var myMarket_default = {
	"001": "ยังไม่มีสินค้า",
	"002": "ไปร้านรหัสเกม",
	"003": "คืนเครดิตทดลองแล้ว",
	"004": "ส่งมอบแล้ว",
	"005": "เงื่อนไขรับประกัน ณ วันที่ซื้อ",
	"006": "ซ่อนรหัส",
	"007": "แสดงรหัสที่ซื้อ",
	"008": "ส่งคำขอคืนเครดิตแล้ว รอทีมงานตรวจสอบ",
	"009": "ขอคืนเครดิตตามเงื่อนไขรับประกัน",
	"010": "เหตุผลขอคืนเครดิต",
	"011": "ส่งคำขอคืนเครดิต",
	"012": "ตั้งค่าการแจ้งเตือน",
	"013": "สกินและกิจกรรมเกมที่ติดตาม",
	"014": "สินค้าใน Wishlist กลับเข้าสต็อก",
	"015": "การส่งมอบคำสั่งซื้อและคำตอบจากทีมช่วยเหลือจะแจ้งเสมอ",
	"016": "บันทึกการแจ้งเตือน",
	"017": "ยังไม่อ่าน",
	"018": "อ่านทั้งหมด",
	"019": "ยังไม่มีการแจ้งเตือน",
	"020": "ทำเครื่องหมายว่าอ่านแล้ว",
	"021": "รหัสเกม",
	"022": "ยังไม่มีคำสั่งซื้อในประเภทนี้"
};
var notifications_default = {
	bell: "การแจ้งเตือน ยังไม่อ่าน {count} รายการ",
	unread: "ยังไม่อ่าน {count} รายการ",
	empty: "ยังไม่มีการแจ้งเตือน",
	refresh: "รีเฟรช",
	more: "ดูรายการเก่ากว่า",
	saved: "บันทึกการตั้งค่าแล้ว",
	required: "การแจ้งเตือนคำสั่งซื้อ การชำระเงิน การส่งมอบ และความปลอดภัยของบัญชีจะแสดงในแอปเสมอ คุณตั้งค่าหมวดที่เลือกได้ รวมถึงคำตอบจากฝ่ายช่วยเหลือด้านล่าง",
	follow: "ติดตามเกมนี้",
	unfollow: "เลิกติดตามเกมนี้",
	preferences: {
		"game_updates": "สกินใหม่และกิจกรรมของเกมที่ติดตาม",
		"restock": "สินค้าที่ติดตามกลับเข้าสต็อก",
		"new_products": "สินค้าใหม่ของเกมที่ติดตาม",
		"price_changes": "ราคาสินค้าที่ติดตามเปลี่ยนแปลง",
		"promotions": "โปรโมชั่น",
		"game_reminders": "เตือนก่อนเริ่มกิจกรรมหรือเปิดตัวสกิน",
		"support": "คำตอบจากฝ่ายช่วยเหลือ",
		"security": "ความปลอดภัยของบัญชี"
	},
	admin: {
		"title": "สถานะการส่งแจ้งเตือนในแอป",
		"status": "สถานะ",
		"queued": "รอส่ง",
		"retrying": "รอส่งใหม่อัตโนมัติ",
		"delivered": "ส่งแล้ว",
		"skipped": "ไม่มีผู้รับที่เข้าเงื่อนไข",
		"failed": "ล้มเหลว",
		"deliveredCount": "จำนวนผู้รับ",
		"failures": "ครั้งที่ล้มเหลวในรอบนี้",
		"created": "เวลาเหตุการณ์",
		"actions": "ดำเนินการ",
		"writeError": "บันทึกการแจ้งเตือนล้มเหลว",
		"retry": "ส่งใหม่ในแอป",
		"requeued": "เพิ่มกลับเข้าคิวแล้ว"
	},
	securityAlwaysOn: "เปิดไว้เสมอ · แจ้งในแอปเท่านั้น"
};
// src/locales/th/portal.json
var portal_default = {
	"001": "เติมเครดิตทดลองและตรวจสอบรายการเคลื่อนไหวของบัญชี",
	"002": "ภาพรวมการดำเนินงานและร้านค้า",
	"003": "เลือกบริการ ตรวจราคา และยืนยันก่อนส่งคำสั่งจำลอง",
	"004": "บัญชีทั้งหมด",
	"005": "บัญชีที่เปิดใช้",
	"006": "คำสั่งซื้อบริการดิจิทัล",
	"007": "รายได้จำลอง",
	"008": "เปิดภาพรวม Admin",
	"009": "เปิดเครื่องมือจัดการที่เหลือ",
	"010": "สวัสดี",
	"011": "สมาชิก",
	"012": "เลือกเกมและแพ็กเกจ",
	"013": "ค้นหาบริการ",
	"014": "หมวดหมู่",
	"015": "ไม่พบบริการ",
	"016": "Catalog จริงจาก 24Social · Checkout จำลอง",
	"017": "Catalog ทดลอง · Checkout จำลอง",
	"018": "ตรวจราคาและสั่งแบบจำลอง",
	"019": "ยืนยันคำสั่งจำลอง",
	"020": "ตรวจราคาปัจจุบัน",
	"021": "URL เป้าหมาย",
	"022": "ยอดก่อนส่วนลด",
	"023": "% · ยอดยืนยัน",
	"024": "ส่งเป็นคำสั่งจำลองบนระบบ Local เท่านั้น",
	"025": "ยืนยันและใช้ TEST WALLET",
	"026": "ดูประวัติบริการ",
	"027": "ยังไม่มีคำสั่งบริการดิจิทัล",
	"028": "เป้าหมาย",
	"029": "เปิดรายละเอียดและการดำเนินการเพิ่มเติม",
	"030": "คำสั่งซื้อ",
	"031": "เปิดเครื่องมือจัดการที่เหลือและสิทธิ์ผู้ใช้",
	"032": "บัญชีนี้ไม่มีสิทธิ์ผู้ดูแลระบบ",
	"033": "เครดิตทดลองคงเหลือ",
	"034": "ยอดจำลองสำหรับการทดสอบบน Local",
	"035": "รายการเคลื่อนไหว",
	"036": "ยังไม่มีธุรกรรม",
	"037": "เครดิตทดลอง (บาท)",
	"038": "เติมเครดิตทดลอง",
	"039": "ยังไม่มีรายการเติมเกม"
};
// src/locales/th/providerCatalog.json
var providerCatalog_default = {
	"001": "แค็ตตาล็อก Provider และ Pricing",
	"002": "ค้นหาเกม แพ็กเกจ หรือบริการ",
	"003": "บริการ",
	"004": "หมวดหมู่ · อ่าน API",
	"005": "เปิด",
	"006": "Provider Balance จริง",
	"007": "รีเฟรช",
	"008": "ตรวจสถานะ Order ที่มีสิทธิ์",
	"009": "ยืนยันว่าเป็น Order ของบัญชี Provider นี้และมีสิทธิ์ตรวจ",
	"010": "อ่านสถานะเท่านั้น ไม่มีการส่งคำสั่งซื้อใหม่ และไม่เดาเลข Order",
	"011": "อ่านสถานะ Order",
	"012": "ตรวจบริการ",
	"013": "ต้นทุน API",
	"014": "THB · ระบุจำนวนหน่วยที่ราคานี้ครอบคลุมตามเอกสาร Provider ก่อนเผยแพร่",
	"015": "Platform ที่ตรวจสอบแล้ว",
	"016": "จำนวนหน่วยต่อราคา API",
	"017": "Markup บริการ (%)",
	"018": "หลักฐานสิทธิ์และหน่วยราคา",
	"019": "เผยแพร่ Catalog จริง แต่ Checkout จำลองเท่านั้น ไม่ส่งคำสั่งซื้อไปยัง 24Social",
	"020": "ตรวจและเผยแพร่เป็น Mock Order",
	"021": "ข้อมูลบริการจริง (",
	"022": ") · รอตรวจสิทธิ์ก่อนเผยแพร่ · คำสั่งซื้อเป็น Mock เท่านั้น",
	"023": "พร้อมใน snapshot",
	"024": "ไม่พร้อม",
	"025": "ต้นทุน Provider",
	"026": "ราคาขายแพ็กเกจเกม",
	"027": "กำหนด Markup เองได้ ประวัติราคาของคำสั่งซื้อเดิมจะเก็บไว้ตามวันที่ซื้อ",
	"028": "ต้นทุน",
	"029": "วิธีคิดราคา",
	"030": "ส่วนต่างคงที่ (บาท)",
	"031": "ราคาขายคงที่ (บาท)",
	"032": "จำนวนเงิน (บาท)",
	"033": "บันทึกราคาแพ็กเกจ",
	"034": "หลักฐานตรวจรายการ",
	"035": "เผยแพร่หลังตรวจราคา",
	"036": "เลือกแพ็กเกจ (แสดง 100 รายการแรกจากผลค้นหา)",
	"037": "เผยแพร่",
	"038": "โปรโมชันปัจจุบัน:",
	"039": "ล้างโปรโมชันปัจจุบัน"
};
// src/locales/th/publicCatalog.json
var publicCatalog_default = {
	"001": "เลือกเกมโปรดและแพ็กเกจที่ใช่ ราคาจากแค็ตตาล็อกจริง",
	"002": "บริการที่ผ่านการตรวจสอบ พร้อมหน่วยราคาและเงื่อนไขที่ชัดเจน",
	"003": "ค้นหาจากชื่อเกม บริการ หรือหมวดหมู่",
	"004": "กำลังโหลดรายการ",
	"005": "แค็ตตาล็อกเกม",
	"006": "บริการที่เผยแพร่",
	"007": "ราคา",
	"008": "ยังไม่มีแพ็กเกจที่เปิดขาย",
	"009": "ดูแพ็กเกจ",
	"010": "รายละเอียดบริการ",
	"011": "ไม่พบรายการที่ค้นหา",
	"012": "ลองค้นหาด้วยชื่ออื่น หรือเลือกบริการที่เปิดให้ใช้งาน",
	"013": "ดูเกมทั้งหมด",
	"014": "แพ็กเกจที่เผยแพร่และราคาขายปัจจุบัน",
	"015": "ข้อมูลจาก 24Social · สั่งแบบจำลองด้วย Test Wallet เท่านั้น",
	"016": "กำลังโหลดแพ็กเกจ",
	"017": "เข้าสู่ระบบเพื่อสั่งซื้อด้วย Test Wallet"
};
var realContent_default = {
	owner: "เจ้าของภาพ",
	rights: "URL หลักฐานสิทธิ์",
	scope: "ขอบเขตสิทธิ์",
	commercial: "ใช้เชิงพาณิชย์",
	editorial: "ใช้ประกอบบทความเท่านั้น",
	provenance: "ที่มาภาพ",
	official: "ประกาศทางการ",
	ownerSupplied: "เจ้าของระบบจัดหา",
	checked: "วันที่ตรวจสอบ",
	expires: "วันสิ้นสุดสิทธิ์",
	sources: "แหล่งข่าวและข้อมูลเกม",
	reviewBoundary: "แหล่งข้อมูลและภาพต้องตรวจแยกกัน การ Sync ไม่อนุมัติการเผยแพร่โดยอัตโนมัติ",
	newsUrl: "URL ข่าวหรือ Feed",
	mode: "ช่องทาง",
	interval: "รอบอัปเดต (นาที)",
	access: "หลักฐานอนุญาตการเข้าถึง Feed",
	accessVerified: "ตรวจสอบข้อกำหนดการเข้าถึงแล้ว",
	enableSync: "เปิด Scheduled Sync",
	save: "บันทึกแหล่งข้อมูล",
	sync: "ตรวจอัปเดต",
	queue: "รายการรอตรวจเนื้อหา",
	ownSummary: "เพิ่มสรุปของ SocialOne ใน CMS แล้วส่งตรวจเผยแพร่",
	history: "ประวัติการ Sync",
	result: "ผลตรวจ",
	saved: "บันทึกแหล่งข้อมูลแล้ว",
	queued: "ส่งงานตรวจอัปเดตแล้ว รีเฟรชเพื่อดูผล",
	dateOnly: "วันที่ตามประกาศ (ไม่ระบุเวลา)",
	upcoming: "เร็ว ๆ นี้",
	available: "ตามช่วงเวลาที่ประกาศ",
	ended: "สิ้นสุดแล้ว",
	unverified: "ยังไม่ยืนยัน",
	imagePending: "ภาพรอตรวจสอบสิทธิ์",
	imageUnavailable: "ภาพไม่พร้อมแสดง",
	skinFacts: "ข้อมูลสกินและกิจกรรมจากประกาศจริง",
	factsBoundary: "บันทึกบทความเป็นฉบับร่างและใช้ชื่อเกมเดียวกันก่อน ระบุเฉพาะข้อมูลที่มีในประกาศ ส่วนที่ไม่ทราบให้เว้นว่าง",
	character: "ชื่อตัวละครทางการ",
	skin: "ชื่อสกินทางการ",
	collection: "คอลเลกชัน",
	rarity: "ระดับความหายาก",
	price: "ราคาที่ประกาศในเกม (ถ้าทราบ)",
	currency: "หน่วยเงินในเกม",
	release: "วันเปิดตัวตามประกาศ",
	endDate: "วันสิ้นสุดตามประกาศ",
	availabilityNote: "ข้อจำกัดภูมิภาคและการวางจำหน่าย",
	factsVerified: "ตรวจข้อเท็จจริงกับประกาศทางการแล้ว",
	saveFacts: "บันทึกข้อมูลจริงในฉบับร่าง",
	draftSlug: "Slug ฉบับร่าง CMS",
	linkDraft: "ผูกกับฉบับร่างที่ตรวจแล้ว",
	reject: "ไม่รับรายการนี้",
	followCharacter: "ติดตามตัวละคร",
	followItem: "ติดตามสกินหรือกิจกรรมนี้",
	checkImage: "ตรวจการเข้าถึงภาพ",
	refresh: "รีเฟรชผลตรวจ",
	roles: {
		"cover": "ภาพปก",
		"icon": "ไอคอน",
		"banner": "แบนเนอร์",
		"gallery": "แกลเลอรี",
		"logo": "โลโก้",
		"character": "ตัวละคร",
		"screenshot": "ภาพหน้าจอ",
		"package": "ภาพแพ็กเกจ",
		"currency": "ไอคอนสกุลเงิน"
	},
	availability: "สถานะตามประกาศ"
};
var shop_default = {
	"001": "เฉพาะรายการโปรด",
	"002": "ซื้อสำเร็จ",
	"003": "เปิดรหัสในสินค้าของฉัน",
	"004": "ตรวจรายการ",
	"005": "ราคาที่ตรวจสอบ",
	"006": "ชำระตามราคาปัจจุบันจากเซิร์ฟเวอร์",
	"007": "ซื้อด้วย TEST WALLET",
	"008": "ไม่พบสินค้าที่ตรงกับตัวกรอง",
	"009": "การรับประกัน",
	"010": "เลือกรายการ",
	"011": "เข้าสู่ระบบเพื่อซื้อ",
	"012": "นำออกจากรายการโปรด",
	"013": "เพิ่มในรายการโปรด",
	quoteChanged: "ราคา หรือรายละเอียดสินค้าเปลี่ยน กรุณาตรวจสอบและยืนยันอีกครั้ง",
	retryQuote: "ตรวจราคาอีกครั้ง",
	retryCheckout: "ตรวจสอบผลการซื้ออีกครั้ง",
	categoriesRedeem: "รหัสแลกรางวัล",
	categoriesLicense: "คีย์เกม",
	categoriesGift: "บัตรของขวัญ",
	recommendedProducts: "สินค้าแนะนำ",
	recentlyViewed: "สินค้าที่ดูล่าสุด"
};
var shopCart_default = {
	"001": "ตะกร้าของฉัน · TEST WALLET",
	"002": "เปิดสินค้าของฉัน",
	"003": "พักสต็อกถึง",
	"004": "การแก้จำนวนสินค้าจะปล่อยสต็อกที่พักไว้",
	"005": "ลดจำนวน",
	"006": "เพิ่มจำนวน",
	"007": "ใช้ส่วนลดสมาชิก VIP หรือคูปองที่ให้ส่วนลดสูงกว่า",
	"008": "ตรวจราคาตะกร้า",
	"009": "ยอดสินค้า",
	"010": "ส่วนลด",
	"011": "ชำระ",
	"012": "สต็อกไม่พอสำหรับจำนวนในตะกร้า",
	"013": "รหัสจะส่งมอบทันทีหลังชำระด้วยเครดิตทดลอง ตรวจสอบสินค้าและเงื่อนไขรับประกันก่อนยืนยัน",
	"014": "พักสต็อก 5 นาที",
	"015": "ยืนยันชำระตะกร้า",
	"016": "เครดิตทดลองไม่เพียงพอ",
	heldTestCredit: "เครดิตทดลองที่พักไว้ {amount}",
	lastReportedHeldTestCredit: "ยอดเครดิตทดลองที่ระบบรายงานว่าพักไว้ครั้งล่าสุด {amount}",
	paymentSuccess: "ชำระด้วยเครดิตทดลองสำเร็จ ใบรายการ #{id}",
	priceChanged: "ราคาสินค้าเปลี่ยน กรุณาตรวจราคาตะกร้าใหม่",
	reserveTestCredit: "พักเครดิตทดลองพร้อมสินค้า",
	stockChanged: "สต็อกหรือสถานะสินค้าเปลี่ยน กรุณาตรวจสอบรายการอีกครั้ง",
	stockHoldExpired: "หมดเวลาพักสต็อกแล้ว จำนวนสินค้าที่พร้อมขายอาจเปลี่ยนแปลง",
	stockReserved: "พักรหัสสินค้าแล้ว ยังไม่หักเครดิตทดลอง",
	walletAndStockReserved: "พักรหัสสินค้าและเครดิตทดลองแล้ว"
};
// src/locales/th/shopFinance.json
var shopFinance_default = {
	"001": "รายงานร้านรหัสเกม · TEST WALLET",
	"002": "รายการ · ยอดขายทดลอง",
	"003": "คืนเครดิต",
	"004": "ส่วนต่างหลังต้นทุนรหัสที่ส่งมอบทั้งหมด",
	"005": "ต้นทุนรหัสที่ส่งมอบแล้วยังคงนับแม้คืนเครดิต ไม่รวมค่าใช้จ่ายดำเนินงาน ยอดเหล่านี้เป็นเครดิตทดลอง ต้นทุนสินค้าเป็นต้นทุนที่ Admin บันทึก แยกจากยอดเงินจริงของ Provider",
	"006": "รหัสคูปอง",
	"007": "ส่วนลดคูปอง (%)",
	"008": "เปิดใช้คูปอง",
	"009": "บันทึกคูปอง",
	"010": "บัญชี",
	"011": "คำขอลูกค้า",
	"012": "ตรวจและคืนเครดิต",
	"013": "เหตุผลอนุมัติคืนเครดิต",
	"014": "คืนได้ครั้งเดียว รหัสที่ส่งมอบแล้วจะไม่กลับเข้าสต็อก",
	"015": "ยืนยันคืน TEST WALLET",
	"016": "บันทึกแล้ว"
};
var socialCatalog_default = {
	"001": "บริการ Social Media",
	"002": "ค้นหาบริการที่ผ่านการตรวจข้อกำหนด ดูราคาขายและจำนวนที่รองรับก่อนเลือกใช้บริการ",
	"003": "ค้นหาและกรองบริการ",
	"004": "ค้นหาชื่อบริการ หรือ Service ID",
	"005": "ทุกหมวดหมู่",
	"006": "ทุกแพลตฟอร์ม",
	"007": "กำลังโหลดบริการ",
	"008": "ต่อ",
	"009": "อยู่ในแค็ตตาล็อก",
	"010": "ไม่พร้อมให้บริการ",
	"011": "ไม่พบรายการที่ตรงกับการค้นหา",
	"012": "ยังไม่มีบริการที่เผยแพร่",
	"013": "ลองค้นหาด้วยชื่อหรือ Service ID หรือเปลี่ยนตัวกรอง",
	"014": "บริการจะแสดงที่นี่เมื่อผ่านการตรวจข้อกำหนดและได้รับอนุมัติให้เผยแพร่",
	"015": "ล้างตัวกรอง",
	"016": "ราคาขาย",
	"017": "การให้บริการ",
	"018": "ข้อมูลแค็ตตาล็อก · ยังไม่เปิดรับคำสั่งซื้อ",
	searchLabel: "ค้นหาบริการ",
	categoryLabel: "หมวดหมู่",
	platformLabel: "แพลตฟอร์ม",
	resultsHeading: "ผลการค้นหาบริการ",
	resultsCount: "พบบริการ {count} รายการ",
	details: "ดูรายละเอียด",
	unit: "หน่วย",
	minimum: "จำนวนขั้นต่ำ",
	maximum: "จำนวนสูงสุด",
	serviceId: "รหัสบริการ: {id}",
	loadError: "ไม่สามารถโหลดแค็ตตาล็อกบริการได้ในขณะนี้ โปรดลองอีกครั้งภายหลัง"
};
var socialCatalogAdmin_default = {
	"001": "แค็ตตาล็อก 24Social",
	"002": "ตรวจข้อมูลต้นทาง กำหนดราคาขายและอนุมัติแยกจากการเผยแพร่",
	"003": "รีเฟรชแค็ตตาล็อก",
	"004": "นำเข้าจาก 24Social",
	"005": "นำเข้าทั้งหมด",
	"006": "พร้อมในฟีด",
	"007": "คัดกรองอัตโนมัติ",
	"008": "Admin ตรวจแล้ว",
	"009": "เผยแพร่ได้",
	"010": "เผยแพร่แล้ว",
	"011": "ยังเผยแพร่ไม่ได้",
	"012": "จัดการบริการ",
	"013": "ปิดรายละเอียด",
	"014": "อยู่ในฟีดล่าสุด",
	"015": "ไม่อยู่ในฟีดล่าสุด",
	"016": "เหตุผลที่จำกัด",
	"017": "Provider ไม่ได้ส่ง Description แยก",
	"018": "ราคาต้นทุน",
	"019": "หน่วยต้นทาง",
	"020": "รอยืนยัน",
	"021": "ขั้นต่ำ",
	"022": "ขั้นสูง",
	"023": "ชื่อที่แสดง",
	"024": "หมวดหมู่ที่แสดง",
	"025": "ราคาขาย (บาท)",
	"026": "จำนวนหน่วยต่อราคาขาย",
	"027": "คำอธิบายสำหรับลูกค้า",
	"028": "บันทึกข้อมูลและราคาขาย",
	"029": "ตรวจ Compliance",
	"030": "ลิงก์ข้อกำหนดของแพลตฟอร์ม",
	"031": "หลักฐานวิธีส่งมอบ หน่วยราคา หรือเหตุผลที่จำกัด",
	"032": "ตรวจล่าสุด",
	"033": "อนุมัติ",
	"034": "ส่งกลับ Draft",
	"035": "จำกัดบริการ",
	"036": "ประวัติราคาขาย",
	"037": "ยังไม่มีประวัติราคา",
	"038": "หน่วย",
	"039": "ค้นหาในแค็ตตาล็อก",
	"040": "ชื่อบริการ หรือ Service ID",
	"041": "หมวดหมู่ต้นทาง",
	"042": "ตัวกรองสถานะ",
	"043": "อยู่ในฟีด",
	"044": "ไม่อยู่ในฟีด",
	"045": "รอกำหนดราคา",
	"046": "จัดการ",
	"047": "ก่อนหน้า",
	"048": "หน้า",
	"049": "ถัดไป",
	"050": "บันทึกเหตุผลที่จำกัด",
	sourcePriceHistory: "ประวัติราคาต้นทาง",
	pending: "รอตรวจ",
	approved: "อนุมัติแล้ว",
	published: "เผยแพร่แล้ว",
	rejected: "ปฏิเสธแล้ว",
	reviewed: "ตรวจแล้ว",
	rejectAction: "ปฏิเสธบริการ",
	state: {
		"draft": "ฉบับร่าง",
		"approved": "อนุมัติแล้ว",
		"published": "เผยแพร่แล้ว",
		"disabled": "ปิดใช้งาน",
		"restricted": "จำกัด",
		"rejected": "ปฏิเสธแล้ว"
	}
};
var storefront_default = {
	"001": "สำรวจตลาดไอดีเกม",
	"002": "ราคาจากแค็ตตาล็อกจริง · สั่งผ่าน Test Wallet",
	"003": "ค้นหา SocialOne",
	"004": "เกม บริการ รหัสเกม หรือข่าวที่คุณกำลังมองหา",
	"005": "บริการ SocialOne",
	"006": "แพ็กเกจเกมจาก 24term",
	"007": "แค็ตตาล็อกที่ผ่านการตรวจสอบ",
	"008": "สินค้าจาก SocialOne",
	"009": "เกมโปรด พร้อมให้คุณไปต่อ",
	"010": "รหัสเกมและของดิจิทัล",
	"011": "ดูร้านทั้งหมด",
	"012": "ยังไม่มีสินค้าพร้อมจำหน่าย",
	"013": "สินค้าจะแสดงเมื่อ SocialOne ตรวจสอบสิทธิ์จำหน่ายและมีสต็อกพร้อมส่งมอบแล้ว",
	"014": "เลือกแพ็กเกจเติมเกม",
	"015": "เลือกบริการจากแค็ตตาล็อกที่ตรวจสอบแล้ว",
	"016": "ตรวจรายละเอียดและราคาต่อหน่วยก่อนสั่งทุกครั้ง",
	"017": "สำรวจบริการ",
	"018": "บริการที่ผ่านการตรวจข้อกำหนด",
	"019": "ดูเงื่อนไข",
	"020": "ยังไม่มีโปรโมชั่นที่เปิดใช้งาน",
	"021": "เลือกแพ็กเกจได้ตามราคาปัจจุบัน ไม่มีโปรโมชั่นหรือยอดขายสมมติ",
	"022": "ดูราคาแพ็กเกจ",
	"023": "ข่าวล่าสุด",
	"024": "ข่าวทั้งหมด",
	"025": "ติดตามข่าวที่ตรวจสอบแหล่งข้อมูลแล้ว",
	"026": "ข่าว แพตช์ และประกาศจะแสดงหลังผู้ดูแลตรวจสอบ หรือนำเข้าจากแหล่งทางการที่ได้รับอนุญาต",
	"027": "ไปศูนย์ข่าวสาร",
	"028": "ไม่พลาดอัปเดตและกิจกรรมเกม",
	"029": "ติดตามสกินและวันกิจกรรมจากประกาศที่ยืนยันแล้ว",
	"030": "เปิดปฏิทิน",
	"031": "พร้อมช่วยคุณทุกขั้นตอน",
	"032": "วิธีเติมเกม การส่งมอบสินค้า และคำถามที่พบบ่อย",
	featuredGamesTitle: "เกมแนะนำ",
	allGamesTitle: "เกมทั้งหมด",
	skinsEmptyTitle: "ยังไม่มีข้อมูลสกินที่ยืนยันแล้ว",
	eventsEmptyTitle: "ยังไม่มีกิจกรรมเกมที่ยืนยันแล้ว",
	paymentUnavailable: "ขณะนี้ยังไม่มีช่องทางชำระเงินหรือเติมเงินที่เปิดให้บริการ",
	catalogUnavailable: "ขณะนี้ไม่สามารถโหลดข้อมูลแค็ตตาล็อกได้ โปรดลองอีกครั้งภายหลัง",
	heroOffersEyebrow: "ข้อเสนอสำหรับเลเวลถัดไป",
	heroNewsEyebrow: "ติดตามทุกความเคลื่อนไหวในเกม"
};
// src/locales/th/supportDesk.json
var supportDesk_default = {
	"001": "คำร้องและบทสนทนา",
	"002": "หัวข้อคำร้อง",
	"003": "ประเภทคำสั่งซื้อที่เกี่ยวข้อง",
	"004": "ไม่ผูกคำสั่งซื้อ",
	"005": "บริการ Social",
	"006": "เลขคำสั่งซื้อ",
	"007": "รายละเอียดคำร้อง",
	"008": "สร้างคำร้อง",
	"009": "เฉพาะคำร้องที่มอบหมายให้ฉัน",
	"010": "ยังไม่มีคำร้องในรายการนี้",
	"011": "ทีมงาน",
	"012": "ลูกค้า",
	"013": "ตอบในบทสนทนา",
	"014": "ส่งข้อความ",
	"015": "ความสำคัญ",
	"016": "ต่ำ",
	"017": "ปกติ",
	"018": "สูง",
	"019": "สถานะคำร้อง",
	"020": "ผู้รับผิดชอบ",
	"021": "ยังไม่มอบหมาย",
	"022": "รับผิดชอบคำร้องนี้",
	"023": "ยกเลิกผู้รับผิดชอบ",
	"024": "บันทึกสถานะและมอบหมาย"
};
var ui_default = {
	skipContent: "ข้ามไปยังเนื้อหา",
	notifications: "การแจ้งเตือน",
	lightMode: "โหมดสว่าง",
	darkMode: "โหมดมืด",
	mainNavigation: "บริการหลัก",
	accountNavigation: "เมนูบัญชี",
	orderHistory: "ประวัติคำสั่งซื้อ",
	myPurchases: "สินค้าของฉัน",
	socialHistory: "ประวัติ Social",
	topupHistory: "ประวัติเติมเกม",
	admin: "จัดการระบบ",
	manageStore: "จัดการร้านและเนื้อหา",
	accountBenefits: "บัญชีและสิทธิประโยชน์",
	register: "สมัครสมาชิก",
	name: "ชื่อ",
	email: "อีเมล",
	password: "รหัสผ่าน",
	confirmPassword: "ยืนยันรหัสผ่าน",
	referral: "โค้ดแนะนำเพื่อน (ถ้ามี)",
	backToLogin: "กลับไปเข้าสู่ระบบ",
	checkingSession: "กำลังตรวจสอบเซสชัน",
	retry: "ลองอีกครั้ง",
	cart: "ตะกร้าของฉัน",
	emptyCart: "ตะกร้ายังว่าง",
	addToCart: "เพิ่มลงตะกร้า",
	remove: "นำออก",
	quantity: "จำนวน",
	stock: "สต็อก",
	outOfStock: "สินค้าหมด",
	coupon: "คูปอง",
	category: "ประเภท",
	"package": "แพ็กเกจ",
	playerUid: "UID ผู้เล่น",
	region: "ภูมิภาค",
	platform: "แพลตฟอร์ม",
	searchProducts: "ค้นหาสินค้า",
	searchGames: "ค้นหาเกม",
	loadingGames: "กำลังโหลดเกม",
	loadingProducts: "กำลังโหลดสินค้า",
	noGames: "ไม่พบเกม",
	noResults: "ไม่พบรายการ",
	allCategories: "ทุกประเภท",
	clearSearch: "ล้างการค้นหา",
	searchResults: "ผลการค้นหา",
	save: "บันทึก",
	cancel: "ยกเลิก",
	status: "สถานะ",
	send: "ส่ง",
	viewAll: "ดูทั้งหมด",
	breadcrumb: "เส้นทางการนำทาง"
};
var validation_default = {
	required: "กรุณากรอกข้อมูลในช่องนี้",
	email: "กรุณากรอกอีเมลให้ถูกต้อง",
	invalid: "กรุณาตรวจสอบค่าที่กรอก",
	passwordMismatch: "รหัสผ่านที่กรอกทั้งสองครั้งไม่ตรงกัน",
	minimumLength: "กรอกอย่างน้อย {count} อักขระ"
};
// src/locales/th/walletDeposits.json
var walletDeposits_default = {
	"001": "เติมเงินผ่าน Omise Merchant TEST",
	"002": "ใช้ทดสอบกับ Omise เท่านั้น กรุณาอย่าสแกน QR ด้วยแอปธนาคารจริง",
	"003": "ยังไม่ได้เปิดช่องทางชำระเงินของ Merchant TEST",
	"004": "ช่องทางชำระเงิน",
	"005": "สร้างรายการเติมเงิน TEST",
	"006": "กำลังโหลดรายการเติมเงิน TEST",
	"007": "โหลดประวัติใหม่",
	"008": "เลขอ้างอิง",
	"009": "หมดอายุ",
	"010": "PromptPay QR จาก Omise TEST",
	"011": "เปิดหน้าทดสอบของ Omise",
	"012": "ใบรับเงินทดสอบ",
	"013": "ผู้ให้บริการยืนยันว่าชำระหลังหมดอายุ",
	"014": "กันเครดิตแล้ว รอผู้ให้บริการยืนยันการคืนเงิน",
	"015": "ยอดคืนเงินอยู่ระหว่างกระทบยอด",
	"016": "ตรวจสอบกับ Omise",
	"017": "ดูรายการเก่า"
};
// src/locales/manifest.json
var manifest_default = [
	{
		"code": "th",
		"htmlLang": "th",
		"nativeName": "ไทย",
		"dir": "ltr",
		"review": "source"
	},
	{
		"code": "en",
		"htmlLang": "en",
		"nativeName": "English",
		"dir": "ltr",
		"review": "preview"
	},
	{
		"code": "zh-hans",
		"htmlLang": "zh-Hans",
		"nativeName": "简体中文",
		"dir": "ltr",
		"review": "preview"
	},
	{
		"code": "zh-hant",
		"htmlLang": "zh-Hant",
		"nativeName": "繁體中文",
		"dir": "ltr",
		"review": "preview"
	},
	{
		"code": "ja",
		"htmlLang": "ja",
		"nativeName": "日本語",
		"dir": "ltr",
		"review": "preview"
	},
	{
		"code": "ko",
		"htmlLang": "ko",
		"nativeName": "한국어",
		"dir": "ltr",
		"review": "preview"
	},
	{
		"code": "id",
		"htmlLang": "id",
		"nativeName": "Bahasa Indonesia",
		"dir": "ltr",
		"review": "preview"
	},
	{
		"code": "ms",
		"htmlLang": "ms",
		"nativeName": "Bahasa Melayu",
		"dir": "ltr",
		"review": "preview"
	},
	{
		"code": "vi",
		"htmlLang": "vi",
		"nativeName": "Tiếng Việt",
		"dir": "ltr",
		"review": "preview"
	},
	{
		"code": "es",
		"htmlLang": "es",
		"nativeName": "Español",
		"dir": "ltr",
		"review": "preview"
	},
	{
		"code": "pt",
		"htmlLang": "pt",
		"nativeName": "Português",
		"dir": "ltr",
		"review": "preview"
	},
	{
		"code": "fr",
		"htmlLang": "fr",
		"nativeName": "Français",
		"dir": "ltr",
		"review": "preview"
	},
	{
		"code": "de",
		"htmlLang": "de",
		"nativeName": "Deutsch",
		"dir": "ltr",
		"review": "preview"
	},
	{
		"code": "ar",
		"htmlLang": "ar",
		"nativeName": "العربية",
		"dir": "rtl",
		"review": "preview"
	}
];
// src/services/browser-preferences.ts
var preferenceKey = "socialone-display-preferences";
function displayThemeKey(preview) {
	return preview ? "socialone-preview-dark" : "socialone-theme";
}
function readDisplayTheme(preview) {
	if (!preview && !remembersDisplay()) return;
	try {
		const value = localStorage.getItem(displayThemeKey(preview));
		if (value === "system") return value;
		if (value === "dark" || value === "true") return "dark";
		if (value === "light" || value === "false") return "light";
	} catch {}
}
function remembersDisplay() {
	try {
		return localStorage.getItem(preferenceKey) === "allow";
	} catch {
		return false;
	}
}
// src/i18n.ts
var locales$1 = manifest_default;
var thai = /* #__PURE__ */ Object.assign({
	"./locales/th/account.json": account_default,
	"./locales/th/admin.json": admin_default,
	"./locales/th/adminCenter.json": adminCenter_default,
	"./locales/th/adminMarket.json": adminMarket_default,
	"./locales/th/affiliateAdmin.json": affiliateAdmin_default,
	"./locales/th/affiliateMarketplace.json": affiliateMarketplace_default,
	"./locales/th/app.json": app_default,
	"./locales/th/assetManager.json": assetManager_default,
	"./locales/th/businessPages.json": businessPages_default,
	"./locales/th/common.json": common_default,
	"./locales/th/content.json": content_default,
	"./locales/th/customer.json": customer_default,
	"./locales/th/emptyPanel.json": emptyPanel_default,
	"./locales/th/errors.json": errors_default,
	"./locales/th/eventCalendar.json": eventCalendar_default,
	"./locales/th/financeReport.json": financeReport_default,
	"./locales/th/gameDetail.json": gameDetail_default,
	"./locales/th/games.json": games_default,
	"./locales/th/help.json": help_default,
	"./locales/th/myMarket.json": myMarket_default,
	"./locales/th/notifications.json": notifications_default,
	"./locales/th/portal.json": portal_default,
	"./locales/th/providerCatalog.json": providerCatalog_default,
	"./locales/th/publicCatalog.json": publicCatalog_default,
	"./locales/th/realContent.json": realContent_default,
	"./locales/th/shop.json": shop_default,
	"./locales/th/shopCart.json": shopCart_default,
	"./locales/th/shopFinance.json": shopFinance_default,
	"./locales/th/socialCatalog.json": socialCatalog_default,
	"./locales/th/socialCatalogAdmin.json": socialCatalogAdmin_default,
	"./locales/th/storefront.json": storefront_default,
	"./locales/th/supportDesk.json": supportDesk_default,
	"./locales/th/ui.json": ui_default,
	"./locales/th/validation.json": validation_default,
	"./locales/th/walletDeposits.json": walletDeposits_default
});
var packs = /* #__PURE__ */ Object.assign({
	"./locales/ar/account.json": () => import("./assets/account-BWqnAxQs.js"),
	"./locales/ar/admin.json": () => import("./assets/admin-Cfk6cqJO.js"),
	"./locales/ar/adminCenter.json": () => import("./assets/adminCenter-zWAaRWqc.js"),
	"./locales/ar/adminMarket.json": () => import("./assets/adminMarket-C_gr8okL.js"),
	"./locales/ar/affiliateAdmin.json": () => import("./assets/affiliateAdmin-Byofk_ah.js"),
	"./locales/ar/affiliateMarketplace.json": () => import("./assets/affiliateMarketplace-BUraA7rc.js"),
	"./locales/ar/app.json": () => import("./assets/app-dvxz795s.js"),
	"./locales/ar/assetManager.json": () => import("./assets/assetManager-BmSMc7w6.js"),
	"./locales/ar/businessPages.json": () => import("./assets/businessPages-DoD-NUfu.js"),
	"./locales/ar/common.json": () => import("./assets/common-DqHJEb1F.js"),
	"./locales/ar/content.json": () => import("./assets/content-B2zLG0Sg.js"),
	"./locales/ar/customer.json": () => import("./assets/customer-CRfUEalr.js"),
	"./locales/ar/emptyPanel.json": () => import("./assets/emptyPanel-BWyDh59E.js"),
	"./locales/ar/errors.json": () => import("./assets/errors-CEw6DPQB.js"),
	"./locales/ar/eventCalendar.json": () => import("./assets/eventCalendar-Gy_cgsRq.js"),
	"./locales/ar/financeReport.json": () => import("./assets/financeReport-E9tR0NjK.js"),
	"./locales/ar/gameDetail.json": () => import("./assets/gameDetail-C2YCj6Hl.js"),
	"./locales/ar/games.json": () => import("./assets/games-BikxCoTG.js"),
	"./locales/ar/help.json": () => import("./assets/help-Ey1Owfch.js"),
	"./locales/ar/myMarket.json": () => import("./assets/myMarket-BnSFliKp.js"),
	"./locales/ar/notifications.json": () => import("./assets/notifications-BGiQJuHZ.js"),
	"./locales/ar/portal.json": () => import("./assets/portal-Ce-bHJDP.js"),
	"./locales/ar/providerCatalog.json": () => import("./assets/providerCatalog-BL9p0RJ8.js"),
	"./locales/ar/publicCatalog.json": () => import("./assets/publicCatalog-Bt6sX5fE.js"),
	"./locales/ar/realContent.json": () => import("./assets/realContent-CfydojJR.js"),
	"./locales/ar/shop.json": () => import("./assets/shop-7EMHP2E4.js"),
	"./locales/ar/shopCart.json": () => import("./assets/shopCart-BBSaWEBF.js"),
	"./locales/ar/shopFinance.json": () => import("./assets/shopFinance-DcF0A07W.js"),
	"./locales/ar/socialCatalog.json": () => import("./assets/socialCatalog-BSHJ7-56.js"),
	"./locales/ar/socialCatalogAdmin.json": () => import("./assets/socialCatalogAdmin-BLsmQf3Z.js"),
	"./locales/ar/storefront.json": () => import("./assets/storefront-BDOjyzkl.js"),
	"./locales/ar/supportDesk.json": () => import("./assets/supportDesk-CIwxSkDq.js"),
	"./locales/ar/ui.json": () => import("./assets/ui-C-DenRtQ.js"),
	"./locales/ar/validation.json": () => import("./assets/validation-BvGcFuHs.js"),
	"./locales/ar/walletDeposits.json": () => import("./assets/walletDeposits-Dizt1hPZ.js"),
	"./locales/de/account.json": () => import("./assets/account-DLfwabV3.js"),
	"./locales/de/admin.json": () => import("./assets/admin-8jxWn_n9.js"),
	"./locales/de/adminCenter.json": () => import("./assets/adminCenter-CtdiY2zD.js"),
	"./locales/de/adminMarket.json": () => import("./assets/adminMarket-BWTK_A3e.js"),
	"./locales/de/affiliateAdmin.json": () => import("./assets/affiliateAdmin-BOb8ihy_.js"),
	"./locales/de/affiliateMarketplace.json": () => import("./assets/affiliateMarketplace-CmpcGcKQ.js"),
	"./locales/de/app.json": () => import("./assets/app-DNd7K1hV.js"),
	"./locales/de/assetManager.json": () => import("./assets/assetManager-CWoWoWD0.js"),
	"./locales/de/businessPages.json": () => import("./assets/businessPages-CAzNWiBb.js"),
	"./locales/de/common.json": () => import("./assets/common-rQvNmD30.js"),
	"./locales/de/content.json": () => import("./assets/content-CHdjJEYL.js"),
	"./locales/de/customer.json": () => import("./assets/customer-C-8r4Vsa.js"),
	"./locales/de/emptyPanel.json": () => import("./assets/emptyPanel-CitI3Ut_.js"),
	"./locales/de/errors.json": () => import("./assets/errors-BgNSgvrp.js"),
	"./locales/de/eventCalendar.json": () => import("./assets/eventCalendar-QHfylvTL.js"),
	"./locales/de/financeReport.json": () => import("./assets/financeReport-BlTSFf3M.js"),
	"./locales/de/gameDetail.json": () => import("./assets/gameDetail-pGgbQ7Tr.js"),
	"./locales/de/games.json": () => import("./assets/games-BJtwj7Qo.js"),
	"./locales/de/help.json": () => import("./assets/help-C1pTWIij.js"),
	"./locales/de/myMarket.json": () => import("./assets/myMarket-DSpcnAyP.js"),
	"./locales/de/notifications.json": () => import("./assets/notifications-BIRAz-Iq.js"),
	"./locales/de/portal.json": () => import("./assets/portal-BNhDl7sq.js"),
	"./locales/de/providerCatalog.json": () => import("./assets/providerCatalog-bak2xnKj.js"),
	"./locales/de/publicCatalog.json": () => import("./assets/publicCatalog-CmGqbQcw.js"),
	"./locales/de/realContent.json": () => import("./assets/realContent-BG_pQKpe.js"),
	"./locales/de/shop.json": () => import("./assets/shop-CzUTeYfe.js"),
	"./locales/de/shopCart.json": () => import("./assets/shopCart-B37kZ7yn.js"),
	"./locales/de/shopFinance.json": () => import("./assets/shopFinance-BL2GmbcO.js"),
	"./locales/de/socialCatalog.json": () => import("./assets/socialCatalog-Gd6CUWR5.js"),
	"./locales/de/socialCatalogAdmin.json": () => import("./assets/socialCatalogAdmin-Cylgnz05.js"),
	"./locales/de/storefront.json": () => import("./assets/storefront-BWipGsCs.js"),
	"./locales/de/supportDesk.json": () => import("./assets/supportDesk-dT30Zf0S.js"),
	"./locales/de/ui.json": () => import("./assets/ui-DZIr2_GX.js"),
	"./locales/de/validation.json": () => import("./assets/validation-D8XfOuoQ.js"),
	"./locales/de/walletDeposits.json": () => import("./assets/walletDeposits-dDST9Cs-.js"),
	"./locales/en/account.json": () => import("./assets/account-CW1tAvCt.js"),
	"./locales/en/admin.json": () => import("./assets/admin-BUYqeDtF.js"),
	"./locales/en/adminCenter.json": () => import("./assets/adminCenter-BL2ATpL5.js"),
	"./locales/en/adminMarket.json": () => import("./assets/adminMarket-DtsztJkt.js"),
	"./locales/en/affiliateAdmin.json": () => import("./assets/affiliateAdmin-CxwH5kXo.js"),
	"./locales/en/affiliateMarketplace.json": () => import("./assets/affiliateMarketplace-CIVZOCcf.js"),
	"./locales/en/app.json": () => import("./assets/app-UKhHGybE.js"),
	"./locales/en/assetManager.json": () => import("./assets/assetManager-gNgfd0xj.js"),
	"./locales/en/businessPages.json": () => import("./assets/businessPages-CFoeGkVQ.js"),
	"./locales/en/common.json": () => import("./assets/common-CCUYcNAN.js"),
	"./locales/en/content.json": () => import("./assets/content-DlnKrOUz.js"),
	"./locales/en/customer.json": () => import("./assets/customer-olYWy14F.js"),
	"./locales/en/emptyPanel.json": () => import("./assets/emptyPanel-Dr-naqiH.js"),
	"./locales/en/errors.json": () => import("./assets/errors-DcboljqD.js"),
	"./locales/en/eventCalendar.json": () => import("./assets/eventCalendar-ChtL1ePM.js"),
	"./locales/en/financeReport.json": () => import("./assets/financeReport-COa7NLfE.js"),
	"./locales/en/gameDetail.json": () => import("./assets/gameDetail-RN0-l0aY.js"),
	"./locales/en/games.json": () => import("./assets/games-Dgza_WNz.js"),
	"./locales/en/help.json": () => import("./assets/help-DdNZbah6.js"),
	"./locales/en/myMarket.json": () => import("./assets/myMarket-BEN_0R69.js"),
	"./locales/en/notifications.json": () => import("./assets/notifications-Dst9fwrZ.js"),
	"./locales/en/portal.json": () => import("./assets/portal-BBTOkMe5.js"),
	"./locales/en/providerCatalog.json": () => import("./assets/providerCatalog-BrwvS-AT.js"),
	"./locales/en/publicCatalog.json": () => import("./assets/publicCatalog-aXO4Devf.js"),
	"./locales/en/realContent.json": () => import("./assets/realContent-CaDvqpFf.js"),
	"./locales/en/shop.json": () => import("./assets/shop-BQpHlnMn.js"),
	"./locales/en/shopCart.json": () => import("./assets/shopCart-BSQ9outT.js"),
	"./locales/en/shopFinance.json": () => import("./assets/shopFinance-B5vu2ORo.js"),
	"./locales/en/socialCatalog.json": () => import("./assets/socialCatalog-BtaGjfHk.js"),
	"./locales/en/socialCatalogAdmin.json": () => import("./assets/socialCatalogAdmin-7mvBRcWx.js"),
	"./locales/en/storefront.json": () => import("./assets/storefront-BcgascZK.js"),
	"./locales/en/supportDesk.json": () => import("./assets/supportDesk-Dvwr92Vb.js"),
	"./locales/en/ui.json": () => import("./assets/ui-DNb4iJzq.js"),
	"./locales/en/validation.json": () => import("./assets/validation--Mw1pt86.js"),
	"./locales/en/walletDeposits.json": () => import("./assets/walletDeposits-wMey_Ihb.js"),
	"./locales/es/account.json": () => import("./assets/account-Cb5Uiq3x.js"),
	"./locales/es/admin.json": () => import("./assets/admin-CbAfqNAb.js"),
	"./locales/es/adminCenter.json": () => import("./assets/adminCenter-TGxzeP1z.js"),
	"./locales/es/adminMarket.json": () => import("./assets/adminMarket-B6HdXxPP.js"),
	"./locales/es/affiliateAdmin.json": () => import("./assets/affiliateAdmin-WVFv_ZFT.js"),
	"./locales/es/affiliateMarketplace.json": () => import("./assets/affiliateMarketplace-D_eNLb5c.js"),
	"./locales/es/app.json": () => import("./assets/app-BHuXlS0A.js"),
	"./locales/es/assetManager.json": () => import("./assets/assetManager-B-yMkU_W.js"),
	"./locales/es/businessPages.json": () => import("./assets/businessPages-BDJtS5jD.js"),
	"./locales/es/common.json": () => import("./assets/common-COQL9zFA.js"),
	"./locales/es/content.json": () => import("./assets/content-DcJi7TsW.js"),
	"./locales/es/customer.json": () => import("./assets/customer-CLYDs4tA.js"),
	"./locales/es/emptyPanel.json": () => import("./assets/emptyPanel-DaFXDSER.js"),
	"./locales/es/errors.json": () => import("./assets/errors-DIE5h5PD.js"),
	"./locales/es/eventCalendar.json": () => import("./assets/eventCalendar-C7NxwkFK.js"),
	"./locales/es/financeReport.json": () => import("./assets/financeReport-BxAyUJAh.js"),
	"./locales/es/gameDetail.json": () => import("./assets/gameDetail-CHHm2-pP.js"),
	"./locales/es/games.json": () => import("./assets/games-BtMv5l6s.js"),
	"./locales/es/help.json": () => import("./assets/help-BturW48c.js"),
	"./locales/es/myMarket.json": () => import("./assets/myMarket-BP2YHuhJ.js"),
	"./locales/es/notifications.json": () => import("./assets/notifications-Csy9-I6h.js"),
	"./locales/es/portal.json": () => import("./assets/portal-cNLWktBQ.js"),
	"./locales/es/providerCatalog.json": () => import("./assets/providerCatalog-CD_pJyI9.js"),
	"./locales/es/publicCatalog.json": () => import("./assets/publicCatalog-5k2okoee.js"),
	"./locales/es/realContent.json": () => import("./assets/realContent-BQGVzlnI.js"),
	"./locales/es/shop.json": () => import("./assets/shop-CHWHdlOo.js"),
	"./locales/es/shopCart.json": () => import("./assets/shopCart-QLYzFJ1V.js"),
	"./locales/es/shopFinance.json": () => import("./assets/shopFinance-CGb1r4q3.js"),
	"./locales/es/socialCatalog.json": () => import("./assets/socialCatalog-BbC0uQJb.js"),
	"./locales/es/socialCatalogAdmin.json": () => import("./assets/socialCatalogAdmin-DaBpsdDk.js"),
	"./locales/es/storefront.json": () => import("./assets/storefront-JdFOkGpg.js"),
	"./locales/es/supportDesk.json": () => import("./assets/supportDesk-BktUXASD.js"),
	"./locales/es/ui.json": () => import("./assets/ui-DNdpU4aZ.js"),
	"./locales/es/validation.json": () => import("./assets/validation-BPV7a8ST.js"),
	"./locales/es/walletDeposits.json": () => import("./assets/walletDeposits-DDbAM3bn.js"),
	"./locales/fr/account.json": () => import("./assets/account-DfQwP-m6.js"),
	"./locales/fr/admin.json": () => import("./assets/admin-dW6dro9w.js"),
	"./locales/fr/adminCenter.json": () => import("./assets/adminCenter-BthLaPD_.js"),
	"./locales/fr/adminMarket.json": () => import("./assets/adminMarket-BW3rarBf.js"),
	"./locales/fr/affiliateAdmin.json": () => import("./assets/affiliateAdmin-BtVFXBuX.js"),
	"./locales/fr/affiliateMarketplace.json": () => import("./assets/affiliateMarketplace-bT3rJkMq.js"),
	"./locales/fr/app.json": () => import("./assets/app-DaRYK9Mn.js"),
	"./locales/fr/assetManager.json": () => import("./assets/assetManager-B-tZe4-0.js"),
	"./locales/fr/businessPages.json": () => import("./assets/businessPages-DN3IxgTR.js"),
	"./locales/fr/common.json": () => import("./assets/common-BQOyB7_2.js"),
	"./locales/fr/content.json": () => import("./assets/content-PKujiWnD.js"),
	"./locales/fr/customer.json": () => import("./assets/customer-C3xYYhJn.js"),
	"./locales/fr/emptyPanel.json": () => import("./assets/emptyPanel-BUtPUxqM.js"),
	"./locales/fr/errors.json": () => import("./assets/errors-BIbUNF-v.js"),
	"./locales/fr/eventCalendar.json": () => import("./assets/eventCalendar-8xwVN9SN.js"),
	"./locales/fr/financeReport.json": () => import("./assets/financeReport-BU8PV1HR.js"),
	"./locales/fr/gameDetail.json": () => import("./assets/gameDetail-Cwm1-PAd.js"),
	"./locales/fr/games.json": () => import("./assets/games-BR6vT8W8.js"),
	"./locales/fr/help.json": () => import("./assets/help-D-2LVMk8.js"),
	"./locales/fr/myMarket.json": () => import("./assets/myMarket-BTYHJUUL.js"),
	"./locales/fr/notifications.json": () => import("./assets/notifications-DY4vxgxW.js"),
	"./locales/fr/portal.json": () => import("./assets/portal-CUa-vEnE.js"),
	"./locales/fr/providerCatalog.json": () => import("./assets/providerCatalog-CbEYQVCf.js"),
	"./locales/fr/publicCatalog.json": () => import("./assets/publicCatalog-Bu4ek9NQ.js"),
	"./locales/fr/realContent.json": () => import("./assets/realContent-Byy14VKB.js"),
	"./locales/fr/shop.json": () => import("./assets/shop-CNhOBqHH.js"),
	"./locales/fr/shopCart.json": () => import("./assets/shopCart-BrNBUX45.js"),
	"./locales/fr/shopFinance.json": () => import("./assets/shopFinance-CSTkhbpX.js"),
	"./locales/fr/socialCatalog.json": () => import("./assets/socialCatalog-CGwY6vme.js"),
	"./locales/fr/socialCatalogAdmin.json": () => import("./assets/socialCatalogAdmin--Ua9qDiF.js"),
	"./locales/fr/storefront.json": () => import("./assets/storefront-DmiTVawA.js"),
	"./locales/fr/supportDesk.json": () => import("./assets/supportDesk-DgTZoI5N.js"),
	"./locales/fr/ui.json": () => import("./assets/ui-DfM_SsZu.js"),
	"./locales/fr/validation.json": () => import("./assets/validation-Q9xcRAU8.js"),
	"./locales/fr/walletDeposits.json": () => import("./assets/walletDeposits-CT1iskos.js"),
	"./locales/id/account.json": () => import("./assets/account-CI_Fa8Ji.js"),
	"./locales/id/admin.json": () => import("./assets/admin-DBAMtuww.js"),
	"./locales/id/adminCenter.json": () => import("./assets/adminCenter-AEbL5DZn.js"),
	"./locales/id/adminMarket.json": () => import("./assets/adminMarket-BbJ43SUb.js"),
	"./locales/id/affiliateAdmin.json": () => import("./assets/affiliateAdmin-BDfNEpBG.js"),
	"./locales/id/affiliateMarketplace.json": () => import("./assets/affiliateMarketplace-DwXw_6uU.js"),
	"./locales/id/app.json": () => import("./assets/app-Biucg1EO.js"),
	"./locales/id/assetManager.json": () => import("./assets/assetManager-D1DtJsA7.js"),
	"./locales/id/businessPages.json": () => import("./assets/businessPages-DbCYhP9W.js"),
	"./locales/id/common.json": () => import("./assets/common-BCPVrAo9.js"),
	"./locales/id/content.json": () => import("./assets/content-Dc5zM9N5.js"),
	"./locales/id/customer.json": () => import("./assets/customer-Df-yHZ9t.js"),
	"./locales/id/emptyPanel.json": () => import("./assets/emptyPanel-CaOo5ZUi.js"),
	"./locales/id/errors.json": () => import("./assets/errors-CEXED6F3.js"),
	"./locales/id/eventCalendar.json": () => import("./assets/eventCalendar-CYoV-k2O.js"),
	"./locales/id/financeReport.json": () => import("./assets/financeReport-DTRD40rR.js"),
	"./locales/id/gameDetail.json": () => import("./assets/gameDetail-C4QC9xbR.js"),
	"./locales/id/games.json": () => import("./assets/games-kzpfpzre.js"),
	"./locales/id/help.json": () => import("./assets/help-Bazl0hS0.js"),
	"./locales/id/myMarket.json": () => import("./assets/myMarket-B5CiTXKE.js"),
	"./locales/id/notifications.json": () => import("./assets/notifications-CutK4vvL.js"),
	"./locales/id/portal.json": () => import("./assets/portal-mdcaA2up.js"),
	"./locales/id/providerCatalog.json": () => import("./assets/providerCatalog-D7e_L1kf.js"),
	"./locales/id/publicCatalog.json": () => import("./assets/publicCatalog-A5EzBN9E.js"),
	"./locales/id/realContent.json": () => import("./assets/realContent-B5gugYSI.js"),
	"./locales/id/shop.json": () => import("./assets/shop-BA8DgrUV.js"),
	"./locales/id/shopCart.json": () => import("./assets/shopCart-D4rhASgs.js"),
	"./locales/id/shopFinance.json": () => import("./assets/shopFinance-Cjq_yfU-.js"),
	"./locales/id/socialCatalog.json": () => import("./assets/socialCatalog-DP9wlJNJ.js"),
	"./locales/id/socialCatalogAdmin.json": () => import("./assets/socialCatalogAdmin-DUwA9kZ7.js"),
	"./locales/id/storefront.json": () => import("./assets/storefront-C0ShydM3.js"),
	"./locales/id/supportDesk.json": () => import("./assets/supportDesk-UWwEMWLf.js"),
	"./locales/id/ui.json": () => import("./assets/ui-IzP0ImcU.js"),
	"./locales/id/validation.json": () => import("./assets/validation-0A89XGmR.js"),
	"./locales/id/walletDeposits.json": () => import("./assets/walletDeposits-_bGgxf3f.js"),
	"./locales/ja/account.json": () => import("./assets/account-Cc-xoiBF.js"),
	"./locales/ja/admin.json": () => import("./assets/admin-DML5y3gs.js"),
	"./locales/ja/adminCenter.json": () => import("./assets/adminCenter-DQp1bGRm.js"),
	"./locales/ja/adminMarket.json": () => import("./assets/adminMarket-BBsbO3XY.js"),
	"./locales/ja/affiliateAdmin.json": () => import("./assets/affiliateAdmin-CmxB_Asy.js"),
	"./locales/ja/affiliateMarketplace.json": () => import("./assets/affiliateMarketplace-tP7SV_OT.js"),
	"./locales/ja/app.json": () => import("./assets/app-CVH7Qk4w.js"),
	"./locales/ja/assetManager.json": () => import("./assets/assetManager-DF3ELXqo.js"),
	"./locales/ja/businessPages.json": () => import("./assets/businessPages-Cug55ZN9.js"),
	"./locales/ja/common.json": () => import("./assets/common-B8P3Yzuj.js"),
	"./locales/ja/content.json": () => import("./assets/content-CK6C0SKk.js"),
	"./locales/ja/customer.json": () => import("./assets/customer-DUj-cbiP.js"),
	"./locales/ja/emptyPanel.json": () => import("./assets/emptyPanel-CWuiE7JZ.js"),
	"./locales/ja/errors.json": () => import("./assets/errors-C6hEWqJc.js"),
	"./locales/ja/eventCalendar.json": () => import("./assets/eventCalendar-BQFWuzt0.js"),
	"./locales/ja/financeReport.json": () => import("./assets/financeReport-e2hPzuY_.js"),
	"./locales/ja/gameDetail.json": () => import("./assets/gameDetail-Cv81Ilcc.js"),
	"./locales/ja/games.json": () => import("./assets/games-DI1yFNA0.js"),
	"./locales/ja/help.json": () => import("./assets/help-BnNGhxUS.js"),
	"./locales/ja/myMarket.json": () => import("./assets/myMarket-BnyO_D-F.js"),
	"./locales/ja/notifications.json": () => import("./assets/notifications-Baej4mgO.js"),
	"./locales/ja/portal.json": () => import("./assets/portal-CAJ8cWRt.js"),
	"./locales/ja/providerCatalog.json": () => import("./assets/providerCatalog-kgpNB8pq.js"),
	"./locales/ja/publicCatalog.json": () => import("./assets/publicCatalog-BwtgtNUb.js"),
	"./locales/ja/realContent.json": () => import("./assets/realContent-B8EOA1ga.js"),
	"./locales/ja/shop.json": () => import("./assets/shop-BTTeNMRU.js"),
	"./locales/ja/shopCart.json": () => import("./assets/shopCart-ClUlHsP9.js"),
	"./locales/ja/shopFinance.json": () => import("./assets/shopFinance-Cz8HSQDQ.js"),
	"./locales/ja/socialCatalog.json": () => import("./assets/socialCatalog-BflrwYoC.js"),
	"./locales/ja/socialCatalogAdmin.json": () => import("./assets/socialCatalogAdmin-C7iWHDHv.js"),
	"./locales/ja/storefront.json": () => import("./assets/storefront-wuGrN4dq.js"),
	"./locales/ja/supportDesk.json": () => import("./assets/supportDesk-zHqQdQGC.js"),
	"./locales/ja/ui.json": () => import("./assets/ui-Buv6hzL6.js"),
	"./locales/ja/validation.json": () => import("./assets/validation-F64VkjNT.js"),
	"./locales/ja/walletDeposits.json": () => import("./assets/walletDeposits-CUcmFxqL.js"),
	"./locales/ko/account.json": () => import("./assets/account-rMMmc8Ej.js"),
	"./locales/ko/admin.json": () => import("./assets/admin-B4pLKSdd.js"),
	"./locales/ko/adminCenter.json": () => import("./assets/adminCenter-xwGcIa0q.js"),
	"./locales/ko/adminMarket.json": () => import("./assets/adminMarket-D8aokgAD.js"),
	"./locales/ko/affiliateAdmin.json": () => import("./assets/affiliateAdmin-Cr59C5p3.js"),
	"./locales/ko/affiliateMarketplace.json": () => import("./assets/affiliateMarketplace-DpmvqNYZ.js"),
	"./locales/ko/app.json": () => import("./assets/app-Dd_6xet3.js"),
	"./locales/ko/assetManager.json": () => import("./assets/assetManager-BkYdlppF.js"),
	"./locales/ko/businessPages.json": () => import("./assets/businessPages-ByspQd3e.js"),
	"./locales/ko/common.json": () => import("./assets/common-DjQtOmbR.js"),
	"./locales/ko/content.json": () => import("./assets/content-BLtHi7xz.js"),
	"./locales/ko/customer.json": () => import("./assets/customer-BdxSclVh.js"),
	"./locales/ko/emptyPanel.json": () => import("./assets/emptyPanel-DUwRCYUo.js"),
	"./locales/ko/errors.json": () => import("./assets/errors-DXxXsDNI.js"),
	"./locales/ko/eventCalendar.json": () => import("./assets/eventCalendar-Cw11gi9T.js"),
	"./locales/ko/financeReport.json": () => import("./assets/financeReport-C9eaJhP7.js"),
	"./locales/ko/gameDetail.json": () => import("./assets/gameDetail-BX0sZlhK.js"),
	"./locales/ko/games.json": () => import("./assets/games-DEm0mfWi.js"),
	"./locales/ko/help.json": () => import("./assets/help-Y1OdOwNC.js"),
	"./locales/ko/myMarket.json": () => import("./assets/myMarket-DJASWrAa.js"),
	"./locales/ko/notifications.json": () => import("./assets/notifications-C7yJkj-A.js"),
	"./locales/ko/portal.json": () => import("./assets/portal-BverkMyk.js"),
	"./locales/ko/providerCatalog.json": () => import("./assets/providerCatalog-CvpA-hkV.js"),
	"./locales/ko/publicCatalog.json": () => import("./assets/publicCatalog-BWiKatkE.js"),
	"./locales/ko/realContent.json": () => import("./assets/realContent-DTJqgm1G.js"),
	"./locales/ko/shop.json": () => import("./assets/shop-ByX4ET2d.js"),
	"./locales/ko/shopCart.json": () => import("./assets/shopCart--U-3ocgD.js"),
	"./locales/ko/shopFinance.json": () => import("./assets/shopFinance-DqbKWSMV.js"),
	"./locales/ko/socialCatalog.json": () => import("./assets/socialCatalog-B1wD_v_4.js"),
	"./locales/ko/socialCatalogAdmin.json": () => import("./assets/socialCatalogAdmin-BKF3aqz3.js"),
	"./locales/ko/storefront.json": () => import("./assets/storefront-CJa3z2oc.js"),
	"./locales/ko/supportDesk.json": () => import("./assets/supportDesk-T4LDJpjt.js"),
	"./locales/ko/ui.json": () => import("./assets/ui-CBxCHq-V.js"),
	"./locales/ko/validation.json": () => import("./assets/validation-rwWVzDI4.js"),
	"./locales/ko/walletDeposits.json": () => import("./assets/walletDeposits-1wK64oe4.js"),
	"./locales/ms/account.json": () => import("./assets/account-CLSq7Wk0.js"),
	"./locales/ms/admin.json": () => import("./assets/admin-CdE3i0Nv.js"),
	"./locales/ms/adminCenter.json": () => import("./assets/adminCenter-DOaEyAFN.js"),
	"./locales/ms/adminMarket.json": () => import("./assets/adminMarket-BuFMR5Lt.js"),
	"./locales/ms/affiliateAdmin.json": () => import("./assets/affiliateAdmin-Cmr04yY4.js"),
	"./locales/ms/affiliateMarketplace.json": () => import("./assets/affiliateMarketplace-kFxLMRhG.js"),
	"./locales/ms/app.json": () => import("./assets/app-CH7Q8S4s.js"),
	"./locales/ms/assetManager.json": () => import("./assets/assetManager-D1JQ4QaU.js"),
	"./locales/ms/businessPages.json": () => import("./assets/businessPages-6qhhc03u.js"),
	"./locales/ms/common.json": () => import("./assets/common-Bv1-nVAF.js"),
	"./locales/ms/content.json": () => import("./assets/content-CemkCPcP.js"),
	"./locales/ms/customer.json": () => import("./assets/customer-B5lwKjYm.js"),
	"./locales/ms/emptyPanel.json": () => import("./assets/emptyPanel-yDWaqwUa.js"),
	"./locales/ms/errors.json": () => import("./assets/errors-Bvq_XPqY.js"),
	"./locales/ms/eventCalendar.json": () => import("./assets/eventCalendar-BvdCOREV.js"),
	"./locales/ms/financeReport.json": () => import("./assets/financeReport-DTI8hbIz.js"),
	"./locales/ms/gameDetail.json": () => import("./assets/gameDetail-CJ1arT8P.js"),
	"./locales/ms/games.json": () => import("./assets/games-C7uD5A9f.js"),
	"./locales/ms/help.json": () => import("./assets/help-Iysb3G0r.js"),
	"./locales/ms/myMarket.json": () => import("./assets/myMarket-jx2330Au.js"),
	"./locales/ms/notifications.json": () => import("./assets/notifications-ZHFylERu.js"),
	"./locales/ms/portal.json": () => import("./assets/portal-DS5RCIfi.js"),
	"./locales/ms/providerCatalog.json": () => import("./assets/providerCatalog-3TU2kGbN.js"),
	"./locales/ms/publicCatalog.json": () => import("./assets/publicCatalog-CSrATxNU.js"),
	"./locales/ms/realContent.json": () => import("./assets/realContent-DNlyEOyB.js"),
	"./locales/ms/shop.json": () => import("./assets/shop-BdkEQGIq.js"),
	"./locales/ms/shopCart.json": () => import("./assets/shopCart-UU2q7hhU.js"),
	"./locales/ms/shopFinance.json": () => import("./assets/shopFinance-DTWag2ur.js"),
	"./locales/ms/socialCatalog.json": () => import("./assets/socialCatalog-DRaFQ900.js"),
	"./locales/ms/socialCatalogAdmin.json": () => import("./assets/socialCatalogAdmin-BNUHKf4g.js"),
	"./locales/ms/storefront.json": () => import("./assets/storefront-CkNnulIM.js"),
	"./locales/ms/supportDesk.json": () => import("./assets/supportDesk-DuMilgxT.js"),
	"./locales/ms/ui.json": () => import("./assets/ui-ByMmXFpG.js"),
	"./locales/ms/validation.json": () => import("./assets/validation-ZVxzVLsc.js"),
	"./locales/ms/walletDeposits.json": () => import("./assets/walletDeposits-BteLBRyM.js"),
	"./locales/pt/account.json": () => import("./assets/account-17hIN2cp.js"),
	"./locales/pt/admin.json": () => import("./assets/admin-DBaxSLl7.js"),
	"./locales/pt/adminCenter.json": () => import("./assets/adminCenter-CiCR4Vn-.js"),
	"./locales/pt/adminMarket.json": () => import("./assets/adminMarket-Dy_mKKkX.js"),
	"./locales/pt/affiliateAdmin.json": () => import("./assets/affiliateAdmin-xaf0DQ6V.js"),
	"./locales/pt/affiliateMarketplace.json": () => import("./assets/affiliateMarketplace-DFcQh5vB.js"),
	"./locales/pt/app.json": () => import("./assets/app-cN0eEVTP.js"),
	"./locales/pt/assetManager.json": () => import("./assets/assetManager-Cv4WexJu.js"),
	"./locales/pt/businessPages.json": () => import("./assets/businessPages-DS9k-oFo.js"),
	"./locales/pt/common.json": () => import("./assets/common-BDvQr4g9.js"),
	"./locales/pt/content.json": () => import("./assets/content-3LUMOFxj.js"),
	"./locales/pt/customer.json": () => import("./assets/customer-C9glP5Cr.js"),
	"./locales/pt/emptyPanel.json": () => import("./assets/emptyPanel-DbeWldbL.js"),
	"./locales/pt/errors.json": () => import("./assets/errors-DI9cHTkN.js"),
	"./locales/pt/eventCalendar.json": () => import("./assets/eventCalendar-4qpe4oZ6.js"),
	"./locales/pt/financeReport.json": () => import("./assets/financeReport-Co5tLFRG.js"),
	"./locales/pt/gameDetail.json": () => import("./assets/gameDetail-EsEEVigX.js"),
	"./locales/pt/games.json": () => import("./assets/games-C4J6fq1F.js"),
	"./locales/pt/help.json": () => import("./assets/help-71Vkqk5E.js"),
	"./locales/pt/myMarket.json": () => import("./assets/myMarket-CaHC4urD.js"),
	"./locales/pt/notifications.json": () => import("./assets/notifications-BoH7KWj2.js"),
	"./locales/pt/portal.json": () => import("./assets/portal-Bjtzh2It.js"),
	"./locales/pt/providerCatalog.json": () => import("./assets/providerCatalog-CwmrL1PL.js"),
	"./locales/pt/publicCatalog.json": () => import("./assets/publicCatalog-Bhqs832w.js"),
	"./locales/pt/realContent.json": () => import("./assets/realContent-PhlZiSZj.js"),
	"./locales/pt/shop.json": () => import("./assets/shop-B1XXwPYu.js"),
	"./locales/pt/shopCart.json": () => import("./assets/shopCart-ClpiT2X-.js"),
	"./locales/pt/shopFinance.json": () => import("./assets/shopFinance-CobywRHg.js"),
	"./locales/pt/socialCatalog.json": () => import("./assets/socialCatalog-DYDzEVQS.js"),
	"./locales/pt/socialCatalogAdmin.json": () => import("./assets/socialCatalogAdmin-Lt0XNFne.js"),
	"./locales/pt/storefront.json": () => import("./assets/storefront-B4i9cVVi.js"),
	"./locales/pt/supportDesk.json": () => import("./assets/supportDesk-BomQ3T1u.js"),
	"./locales/pt/ui.json": () => import("./assets/ui-Cimqfu2F.js"),
	"./locales/pt/validation.json": () => import("./assets/validation-D-a3fK8d.js"),
	"./locales/pt/walletDeposits.json": () => import("./assets/walletDeposits-RyZRAh4l.js"),
	"./locales/vi/account.json": () => import("./assets/account-CtXdacBE.js"),
	"./locales/vi/admin.json": () => import("./assets/admin-BrH3aZCN.js"),
	"./locales/vi/adminCenter.json": () => import("./assets/adminCenter-BVwvabZW.js"),
	"./locales/vi/adminMarket.json": () => import("./assets/adminMarket-pXGF1NUg.js"),
	"./locales/vi/affiliateAdmin.json": () => import("./assets/affiliateAdmin-B7c4d1cZ.js"),
	"./locales/vi/affiliateMarketplace.json": () => import("./assets/affiliateMarketplace-CqMo32cM.js"),
	"./locales/vi/app.json": () => import("./assets/app-DoN2BrNt.js"),
	"./locales/vi/assetManager.json": () => import("./assets/assetManager-CN-pVOO2.js"),
	"./locales/vi/businessPages.json": () => import("./assets/businessPages-mbT2NiC4.js"),
	"./locales/vi/common.json": () => import("./assets/common-196-AW_j.js"),
	"./locales/vi/content.json": () => import("./assets/content-EE2dWtD3.js"),
	"./locales/vi/customer.json": () => import("./assets/customer-BXdhERHP.js"),
	"./locales/vi/emptyPanel.json": () => import("./assets/emptyPanel-e-33xJU_.js"),
	"./locales/vi/errors.json": () => import("./assets/errors-CN4TwHef.js"),
	"./locales/vi/eventCalendar.json": () => import("./assets/eventCalendar-B-zlQSuP.js"),
	"./locales/vi/financeReport.json": () => import("./assets/financeReport-BF9LMjh4.js"),
	"./locales/vi/gameDetail.json": () => import("./assets/gameDetail-BR-usG2I.js"),
	"./locales/vi/games.json": () => import("./assets/games-C5YeX6ab.js"),
	"./locales/vi/help.json": () => import("./assets/help-CYaZM-jO.js"),
	"./locales/vi/myMarket.json": () => import("./assets/myMarket-BCMRIstH.js"),
	"./locales/vi/notifications.json": () => import("./assets/notifications-DZh9tOSP.js"),
	"./locales/vi/portal.json": () => import("./assets/portal-D_RDG3-v.js"),
	"./locales/vi/providerCatalog.json": () => import("./assets/providerCatalog-BklAiRho.js"),
	"./locales/vi/publicCatalog.json": () => import("./assets/publicCatalog-BdhpXDCj.js"),
	"./locales/vi/realContent.json": () => import("./assets/realContent-Ctkw79zI.js"),
	"./locales/vi/shop.json": () => import("./assets/shop-D8R5jITz.js"),
	"./locales/vi/shopCart.json": () => import("./assets/shopCart-CmAw-ZS0.js"),
	"./locales/vi/shopFinance.json": () => import("./assets/shopFinance-ODRhFWa_.js"),
	"./locales/vi/socialCatalog.json": () => import("./assets/socialCatalog-Ps2KzlrT.js"),
	"./locales/vi/socialCatalogAdmin.json": () => import("./assets/socialCatalogAdmin-DuwC00jU.js"),
	"./locales/vi/storefront.json": () => import("./assets/storefront-awJ8Xyq1.js"),
	"./locales/vi/supportDesk.json": () => import("./assets/supportDesk-CqwtUQb7.js"),
	"./locales/vi/ui.json": () => import("./assets/ui-DqRecyEi.js"),
	"./locales/vi/validation.json": () => import("./assets/validation--g5mIyhw.js"),
	"./locales/vi/walletDeposits.json": () => import("./assets/walletDeposits-BW13miwt.js"),
	"./locales/zh-hans/account.json": () => import("./assets/account-52wgT530.js"),
	"./locales/zh-hans/admin.json": () => import("./assets/admin-D7MMS5fy.js"),
	"./locales/zh-hans/adminCenter.json": () => import("./assets/adminCenter-CvAX69EL.js"),
	"./locales/zh-hans/adminMarket.json": () => import("./assets/adminMarket-BTCGtl4L.js"),
	"./locales/zh-hans/affiliateAdmin.json": () => import("./assets/affiliateAdmin-CqrVRk1O.js"),
	"./locales/zh-hans/affiliateMarketplace.json": () => import("./assets/affiliateMarketplace-DUPOY77H.js"),
	"./locales/zh-hans/app.json": () => import("./assets/app-BKfssAA1.js"),
	"./locales/zh-hans/assetManager.json": () => import("./assets/assetManager-UjHxBHgS.js"),
	"./locales/zh-hans/businessPages.json": () => import("./assets/businessPages-JncUtElp.js"),
	"./locales/zh-hans/common.json": () => import("./assets/common-cmRbcwBv.js"),
	"./locales/zh-hans/content.json": () => import("./assets/content-CBZFxsZH.js"),
	"./locales/zh-hans/customer.json": () => import("./assets/customer-CYGDy7jn.js"),
	"./locales/zh-hans/emptyPanel.json": () => import("./assets/emptyPanel-DdFS3aqo.js"),
	"./locales/zh-hans/errors.json": () => import("./assets/errors-w9UAEXhx.js"),
	"./locales/zh-hans/eventCalendar.json": () => import("./assets/eventCalendar-BEfHSekf.js"),
	"./locales/zh-hans/financeReport.json": () => import("./assets/financeReport-B7_KolGu.js"),
	"./locales/zh-hans/gameDetail.json": () => import("./assets/gameDetail-CZVOP0Ev.js"),
	"./locales/zh-hans/games.json": () => import("./assets/games-ChLfaYIO.js"),
	"./locales/zh-hans/help.json": () => import("./assets/help-DiP8FFpe.js"),
	"./locales/zh-hans/myMarket.json": () => import("./assets/myMarket-DiJvVVlu.js"),
	"./locales/zh-hans/notifications.json": () => import("./assets/notifications-CJbuDWUY.js"),
	"./locales/zh-hans/portal.json": () => import("./assets/portal-HZaB9uIi.js"),
	"./locales/zh-hans/providerCatalog.json": () => import("./assets/providerCatalog-Doxn9SCb.js"),
	"./locales/zh-hans/publicCatalog.json": () => import("./assets/publicCatalog-DwkK60Sy.js"),
	"./locales/zh-hans/realContent.json": () => import("./assets/realContent-i_xyWgmy.js"),
	"./locales/zh-hans/shop.json": () => import("./assets/shop-BhattPnt.js"),
	"./locales/zh-hans/shopCart.json": () => import("./assets/shopCart-ClcS9JS3.js"),
	"./locales/zh-hans/shopFinance.json": () => import("./assets/shopFinance-CJR_ABG0.js"),
	"./locales/zh-hans/socialCatalog.json": () => import("./assets/socialCatalog-CFfl5rd5.js"),
	"./locales/zh-hans/socialCatalogAdmin.json": () => import("./assets/socialCatalogAdmin-DrGvHRwU.js"),
	"./locales/zh-hans/storefront.json": () => import("./assets/storefront-CbkgL4En.js"),
	"./locales/zh-hans/supportDesk.json": () => import("./assets/supportDesk-DqBUVFWZ.js"),
	"./locales/zh-hans/ui.json": () => import("./assets/ui-CgDfYQBv.js"),
	"./locales/zh-hans/validation.json": () => import("./assets/validation-BOSEhlSU.js"),
	"./locales/zh-hans/walletDeposits.json": () => import("./assets/walletDeposits-B-i6yPMg.js"),
	"./locales/zh-hant/account.json": () => import("./assets/account-CX1Cf9ni.js"),
	"./locales/zh-hant/admin.json": () => import("./assets/admin-BstbX8JY.js"),
	"./locales/zh-hant/adminCenter.json": () => import("./assets/adminCenter-Cx9YJ0H1.js"),
	"./locales/zh-hant/adminMarket.json": () => import("./assets/adminMarket-Dxq9WnXV.js"),
	"./locales/zh-hant/affiliateAdmin.json": () => import("./assets/affiliateAdmin-DogHt_Cd.js"),
	"./locales/zh-hant/affiliateMarketplace.json": () => import("./assets/affiliateMarketplace-DMjCGzOv.js"),
	"./locales/zh-hant/app.json": () => import("./assets/app-D99NhQUU.js"),
	"./locales/zh-hant/assetManager.json": () => import("./assets/assetManager-DS4sB0KW.js"),
	"./locales/zh-hant/businessPages.json": () => import("./assets/businessPages-C8fJRS9V.js"),
	"./locales/zh-hant/common.json": () => import("./assets/common-CyJxNKc2.js"),
	"./locales/zh-hant/content.json": () => import("./assets/content-CY5hcBt7.js"),
	"./locales/zh-hant/customer.json": () => import("./assets/customer-xXdZ7ybY.js"),
	"./locales/zh-hant/emptyPanel.json": () => import("./assets/emptyPanel-Br2DOfkV.js"),
	"./locales/zh-hant/errors.json": () => import("./assets/errors-BPfvEYyN.js"),
	"./locales/zh-hant/eventCalendar.json": () => import("./assets/eventCalendar-D7OK2NlM.js"),
	"./locales/zh-hant/financeReport.json": () => import("./assets/financeReport-C-A5A0pq.js"),
	"./locales/zh-hant/gameDetail.json": () => import("./assets/gameDetail-DVX-m5UA.js"),
	"./locales/zh-hant/games.json": () => import("./assets/games-L2KDNjHQ.js"),
	"./locales/zh-hant/help.json": () => import("./assets/help-CDnAcw6G.js"),
	"./locales/zh-hant/myMarket.json": () => import("./assets/myMarket-DX4ER9Qj.js"),
	"./locales/zh-hant/notifications.json": () => import("./assets/notifications-DXiPbdjU.js"),
	"./locales/zh-hant/portal.json": () => import("./assets/portal-CnajDPT5.js"),
	"./locales/zh-hant/providerCatalog.json": () => import("./assets/providerCatalog-B9-rCsiH.js"),
	"./locales/zh-hant/publicCatalog.json": () => import("./assets/publicCatalog-Azu9yQyU.js"),
	"./locales/zh-hant/realContent.json": () => import("./assets/realContent-BHjypzmk.js"),
	"./locales/zh-hant/shop.json": () => import("./assets/shop-BOFuV-FO.js"),
	"./locales/zh-hant/shopCart.json": () => import("./assets/shopCart-azP_Uzuh.js"),
	"./locales/zh-hant/shopFinance.json": () => import("./assets/shopFinance-C0j0Ce9U.js"),
	"./locales/zh-hant/socialCatalog.json": () => import("./assets/socialCatalog-BwaPPiVO.js"),
	"./locales/zh-hant/socialCatalogAdmin.json": () => import("./assets/socialCatalogAdmin-DKJNIKzM.js"),
	"./locales/zh-hant/storefront.json": () => import("./assets/storefront-DPqaULAH.js"),
	"./locales/zh-hant/supportDesk.json": () => import("./assets/supportDesk-ChW0hpjU.js"),
	"./locales/zh-hant/ui.json": () => import("./assets/ui-BzcvB11p.js"),
	"./locales/zh-hant/validation.json": () => import("./assets/validation-Dc_ucTwg.js"),
	"./locales/zh-hant/walletDeposits.json": () => import("./assets/walletDeposits-BpmyFph8.js")
});
function supportedLocale(value) {
	return typeof value === "string" ? locales$1.find((item) => item.code === value.toLowerCase())?.code : void 0;
}
var localeCode = (value) => supportedLocale(value) ?? "th";
var localePrefix = new RegExp("^/(" + locales$1.map((x) => x.code).join("|") + ")(?=/|[?#]|$)", "i");
var stripLocale = (path) => path.replace(localePrefix, "") || "/";
function localizedPath(path, locale) {
	return "/" + localeCode(locale) + (path === "/" ? "/" : stripLocale(path));
}
function storedLocale() {
	try {
		return supportedLocale(localStorage.getItem("socialone-locale"));
	} catch {
		return;
	}
}
async function messagesFor(code) {
	if (localeCode(code) === "th") return Object.fromEntries(Object.entries(thai).map(([path, value]) => [path.split("/").at(-1).slice(0, -5), value]));
	const folder = `./locales/${localeCode(code)}/`;
	const files = Object.entries(packs).filter(([path]) => path.startsWith(folder));
	const modules = await Promise.all(files.map(async ([path, load]) => {
		const module = await load();
		return [path.split("/").at(-1).slice(0, -5), module.default];
	}));
	return Object.fromEntries(modules);
}
async function makeI18n(code) {
	code = localeCode(code);
	const required = code === "th" ? ["th"] : ["th", code];
	const messages = Object.fromEntries(await Promise.all(required.map(async (language) => [language, await messagesFor(language)])));
	return createI18n({
		legacy: false,
		locale: code,
		fallbackLocale: "th",
		missingWarn: false,
		fallbackWarn: false,
		messages
	});
}
// src/services/api.ts
var captureSessionCheck;
var apiRequestsInFlight = 0;
function publishApiActivity() {
	if (typeof window === "undefined" || typeof document === "undefined") return;
	document.documentElement.dataset.socialOneApiBusy = apiRequestsInFlight > 0 ? "true" : "false";
	window.dispatchEvent(new CustomEvent("socialone:api-activity", { detail: { pending: apiRequestsInFlight } }));
}
function observeUnauthorized(capture) {
	captureSessionCheck = capture;
	return () => {
		if (captureSessionCheck === capture) captureSessionCheck = void 0;
	};
}
async function api(route, options) {
	apiRequestsInFlight += 1;
	publishApiActivity();
	try {
		const checkSession = [
			"login",
			"register",
			"me"
		].includes(route) ? void 0 : captureSessionCheck?.();
		const response = await fetch("/api/v1/" + route, {
			method: options ? "POST" : "GET",
			credentials: "same-origin",
			redirect: "error",
			signal: AbortSignal.timeout(15e3),
			headers: options ? {
				"Content-Type": "application/json",
				"X-CSRF-Token": options.csrf ?? ""
			} : void 0,
			body: options ? JSON.stringify(options.body) : void 0
		}).catch(async (failure) => {
			throw new Error(await requestError(), { cause: failure });
		});
		document.documentElement.dataset.fixtures = response.headers.get("X-SocialOne-Fixtures") === "1" ? "true" : "false";
		if (!response.ok) {
			if (response.status === 401) await checkSession?.();
			const data = await response.json().catch(() => ({}));
			const source = typeof data.error === "string" ? data.error : void 0;
			throw Object.assign(new Error(await requestError(response.status, source), { cause: source }), { status: response.status });
		}
		return response.json();
	} finally {
		apiRequestsInFlight = Math.max(0, apiRequestsInFlight - 1);
		publishApiActivity();
	}
}
async function requestError(status = 0, source) {
	const code = localeCode(document.documentElement.lang);
	const messages = await messagesFor(code);
	if (status === 401) return messages.errors?.unauthorized;
	if (status === 403) return messages.errors?.forbidden;
	if (status === 404) return messages.common?.notFound;
	if (status === 429) return messages.errors?.rateLimited;
	if (status === 400 || status === 422) {
		if (code === "th" && source) return source;
		return messages.validation?.invalid;
	}
	if (status === 409 && source) return code === "th" ? source : messages.errors?.conflict;
	return messages.common?.loadError;
}
var formatters = /* @__PURE__ */ new Map();
function displayLocale() {
	const code = getCurrentInstance$1()?.appContext.config.globalProperties.$i18n?.locale;
	return locales$1.find((x) => x.code === code)?.htmlLang || "th";
}
function money(satang) {
	const code = displayLocale();
	if (!formatters.has(code)) formatters.set(code, new Intl.NumberFormat(code, {
		style: "currency",
		currency: "THB"
	}));
	return formatters.get(code).format(satang / 100);
}
// src/components/LocaleLink.vue?vue&type=script&setup=true&lang.ts
var LocaleLink_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	inheritAttrs: false,
	__name: "LocaleLink",
	__ssrInlineRender: true,
	props: { to: {} },
	setup(__props) {
		const props = __props;
		const route = useRoute();
		const destination = computed(() => {
			const code = localeCode(route.params.locale);
			if (typeof props.to === "string") return props.to.startsWith("/") ? localizedPath(props.to, code) : props.to;
			return "path" in props.to && props.to.path ? {
				...props.to,
				path: localizedPath(props.to.path, code)
			} : props.to;
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(ssrRenderComponent(unref(RouterLink), mergeProps({
				to: destination.value,
				tabindex: "0"
			}, _ctx.$attrs, _attrs), {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) ssrRenderSlot(_ctx.$slots, "default", {}, null, _push, _parent, _scopeId);
					else return [renderSlot(_ctx.$slots, "default")];
				}),
				_: 3
			}, _parent));
		};
	}
});
// src/components/LocaleLink.vue
var _sfc_setup$28 = LocaleLink_vue_vue_type_script_setup_true_lang_default.setup;
LocaleLink_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/LocaleLink.vue");
	return _sfc_setup$28 ? _sfc_setup$28(props, ctx) : void 0;
};
var LocaleLink_default = LocaleLink_vue_vue_type_script_setup_true_lang_default;
// src/components/PublishedPages.vue?vue&type=script&setup=true&lang.ts
var PublishedPages_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "PublishedPages",
	__ssrInlineRender: true,
	props: { mode: { default: "page" } },
	setup(__props) {
		const props = __props;
		const route = useRoute();
		const snapshot = usePublicData();
		const { t, locale } = useI18n();
		const labels = {
			page: "pages",
			news: "news",
			event: "events",
			skin: "skins",
			promotion: "promotions",
			help: "help",
			faq: "faq",
			banner: "publishedAnnouncements"
		};
		function localTime(instant) {
			const date = new Date(instant);
			if (!Number.isFinite(date.valueOf())) return instant;
			return date.toLocaleString(locale.value, {
				year: "numeric",
				month: "short",
				day: "numeric",
				hour: "2-digit",
				minute: "2-digit",
				timeZone: "Asia/Bangkok",
				timeZoneName: "short"
			});
		}
		const item = ref(snapshot.value?.published_item);
		const banners = ref([]);
		const pages = ref(snapshot.value?.published_items || []);
		const error = ref("");
		const loading = ref(true);
		let loadId = 0;
		function collectionPath(kind) {
			if (kind === "faq" || kind === "help") return "/help";
			if (kind === "skin") return "/skins";
			if (kind === "event") return "/events";
			if (kind === "promotion") return "/promotions";
			if (kind === "banner" || kind === "page") return "/pages";
			return "/news";
		}
		async function load() {
			loading.value = true;
			const request = ++loadId;
			error.value = "";
			item.value = void 0;
			banners.value = [];
			pages.value = [];
			try {
				const locale = encodeURIComponent(String(route.params.locale || "th"));
				if (props.mode === "banner") {
					const result = await api(`studio/public/banners?locale=${locale}`);
					if (request === loadId) banners.value = result.items;
				} else if (props.mode === "listing") {
					const result = await api(`studio/public/items?kind=page&locale=${locale}`);
					if (request === loadId) pages.value = result.items;
				} else {
					const result = await api(`studio/public/${encodeURIComponent(String(route.params.slug || ""))}?locale=${locale}`);
					if (request === loadId) item.value = result.item;
				}
			} catch (e) {
				if (request === loadId) error.value = e.message;
			} finally {
				if (request === loadId) loading.value = false;
			}
		}
		onMounted(() => {
			if (!(props.mode === "listing" ? snapshot.value?.page === "published-pages" && Array.isArray(snapshot.value.published_items) : snapshot.value?.page === "published-page" && Boolean(snapshot.value.published_item))) load();
		});
		watch(() => [
			props.mode,
			route.params.slug,
			route.params.locale
		], () => {
			load();
		});
		return (_ctx, _push, _parent, _attrs) => {
			if (__props.mode === "banner") {
				_push(`<section${ssrRenderAttrs(mergeProps({
					class: "published-banners",
					"aria-label": unref(t)("common.publishedAnnouncements")
				}, _attrs))} data-v-1d668f2d><!--[-->`);
				ssrRenderList(banners.value, (banner) => {
					_push(`<article data-v-1d668f2d>`);
					_push(ssrRenderComponent(LocaleLink_default, { to: "/pages/" + banner.slug }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								if (banner.image_url) _push(`<img${ssrRenderAttr("src", banner.image_url)}${ssrRenderAttr("alt", banner.image_alt)} data-v-1d668f2d${_scopeId}>`);
								else _push(`<!---->`);
								_push(`<span data-v-1d668f2d${_scopeId}><b data-v-1d668f2d${_scopeId}>${ssrInterpolate(banner.title)} `);
								if (banner.data_source === "SIMULATED") _push(`<span class="simulated-content-label" data-v-1d668f2d${_scopeId}>SIMULATED EXAMPLE</span>`);
								else _push(`<!---->`);
								_push(`</b><small data-v-1d668f2d${_scopeId}>${ssrInterpolate(banner.summary)}</small></span>`);
							} else return [banner.image_url ? (openBlock(), createBlock("img", {
								key: 0,
								src: banner.image_url,
								alt: banner.image_alt
							}, null, 8, ["src", "alt"])) : createCommentVNode("", true), createVNode("span", null, [createVNode("b", null, [createTextVNode(toDisplayString$1(banner.title) + " ", 1), banner.data_source === "SIMULATED" ? (openBlock(), createBlock("span", {
								key: 0,
								class: "simulated-content-label"
							}, "SIMULATED EXAMPLE")) : createCommentVNode("", true)]), createVNode("small", null, toDisplayString$1(banner.summary), 1)])];
						}),
						_: 2
					}, _parent));
					_push(`</article>`);
				});
				_push(`<!--]--></section>`);
			} else if (__props.mode === "listing") {
				_push(`<section${ssrRenderAttrs(mergeProps({ class: "published-page" }, _attrs))} data-v-1d668f2d><h1 data-v-1d668f2d>${ssrInterpolate(unref(t)("common.pages"))}</h1>`);
				if (loading.value) _push(`<p role="status" data-v-1d668f2d>${ssrInterpolate(unref(t)("common.loadingPage"))}</p>`);
				else if (error.value) _push(`<p role="status" data-v-1d668f2d>${ssrInterpolate(error.value)}</p>`);
				else _push(`<!---->`);
				_push(`<!--[-->`);
				ssrRenderList(pages.value, (page) => {
					_push(`<article data-v-1d668f2d>`);
					_push(ssrRenderComponent(LocaleLink_default, { to: "/pages/" + page.slug }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								_push(`<h2 data-v-1d668f2d${_scopeId}>${ssrInterpolate(page.title)} `);
								if (page.data_source === "SIMULATED") _push(`<span class="simulated-content-label" data-v-1d668f2d${_scopeId}>SIMULATED EXAMPLE</span>`);
								else _push(`<!---->`);
								_push(`</h2><p data-v-1d668f2d${_scopeId}>${ssrInterpolate(page.summary)}</p>`);
							} else return [createVNode("h2", null, [createTextVNode(toDisplayString$1(page.title) + " ", 1), page.data_source === "SIMULATED" ? (openBlock(), createBlock("span", {
								key: 0,
								class: "simulated-content-label"
							}, "SIMULATED EXAMPLE")) : createCommentVNode("", true)]), createVNode("p", null, toDisplayString$1(page.summary), 1)];
						}),
						_: 2
					}, _parent));
					_push(`</article>`);
				});
				_push(`<!--]-->`);
				if (!loading.value && !error.value && !pages.value.length) _push(`<p role="status" data-v-1d668f2d>${ssrInterpolate(unref(t)("common.noPublishedPages"))}</p>`);
				else _push(`<!---->`);
				_push(`</section>`);
			} else {
				_push(`<section${ssrRenderAttrs(mergeProps({ class: "published-page" }, _attrs))} data-v-1d668f2d>`);
				if (loading.value) _push(`<p role="status" data-v-1d668f2d>${ssrInterpolate(unref(t)("common.loadingPage"))}</p>`);
				else if (error.value) _push(`<p role="status" data-v-1d668f2d>${ssrInterpolate(error.value)}</p>`);
				else _push(`<!---->`);
				if (item.value) {
					_push(`<article${ssrRenderAttr("data-content-kind", item.value.kind)}${ssrRenderAttr("data-content-source", item.value.data_source)} data-v-1d668f2d><p class="eyebrow" data-v-1d668f2d>${ssrInterpolate(unref(t)("common." + (labels[item.value.kind] ?? "pages")))}`);
					if (item.value.region) _push(`<span data-v-1d668f2d> · ${ssrInterpolate(item.value.region)}</span>`);
					else _push(`<!---->`);
					_push(` `);
					if (item.value.data_source === "SIMULATED") _push(`<span class="simulated-content-label" data-v-1d668f2d>SIMULATED EXAMPLE</span>`);
					else _push(`<!---->`);
					_push(`</p>`);
					if (item.value.image_url) _push(`<img${ssrRenderAttr("src", item.value.image_url)}${ssrRenderAttr("alt", item.value.image_alt)} data-v-1d668f2d>`);
					else _push(`<!---->`);
					_push(`<h1 data-v-1d668f2d>${ssrInterpolate(item.value.title)}</h1><p class="summary" data-v-1d668f2d>${ssrInterpolate(item.value.summary)}</p><p class="body" data-v-1d668f2d>${ssrInterpolate(item.value.body)}</p>`);
					if (item.value.starts_at || item.value.ends_at) {
						_push(`<p class="published-window" data-v-1d668f2d>`);
						if (item.value.starts_at) _push(`<span data-v-1d668f2d>${ssrInterpolate(unref(t)("common.publishedStart"))} <time${ssrRenderAttr("datetime", item.value.starts_at)} data-v-1d668f2d>${ssrInterpolate(localTime(item.value.starts_at))}</time></span>`);
						else _push(`<!---->`);
						if (item.value.ends_at) _push(`<span data-v-1d668f2d>${ssrInterpolate(unref(t)("common.publishedEnd"))} <time${ssrRenderAttr("datetime", item.value.ends_at)} data-v-1d668f2d>${ssrInterpolate(localTime(item.value.ends_at))}</time></span>`);
						else _push(`<!---->`);
						_push(`</p>`);
					} else _push(`<!---->`);
					_push(`<a${ssrRenderAttr("href", item.value.source_url)} target="_blank" rel="noopener noreferrer" data-v-1d668f2d>${ssrInterpolate(unref(t)("common.publishedSource"))} · <bdi data-v-1d668f2d>${ssrInterpolate(item.value.source_owner)}</bdi></a><p data-v-1d668f2d>`);
					if (collectionPath(item.value.kind) !== "/pages") {
						_push(`<!--[-->`);
						_push(ssrRenderComponent(LocaleLink_default, { to: collectionPath(item.value.kind) }, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) _push(`${ssrInterpolate(unref(t)("common.browsePublishedCategory"))}`);
								else return [createTextVNode(toDisplayString$1(unref(t)("common.browsePublishedCategory")), 1)];
							}),
							_: 1
						}, _parent));
						_push(` · <!--]-->`);
					} else _push(`<!---->`);
					_push(ssrRenderComponent(LocaleLink_default, { to: "/pages" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(unref(t)("common.pages"))}`);
							else return [createTextVNode(toDisplayString$1(unref(t)("common.pages")), 1)];
						}),
						_: 1
					}, _parent));
					_push(`</p></article>`);
				} else _push(`<!---->`);
				_push(`</section>`);
			}
		};
	}
});
// \0plugin-vue:export-helper
var _plugin_vue_export_helper_default = (sfc, props) => {
	const target = sfc.__vccOpts || sfc;
	for (const [key, val] of props) target[key] = val;
	return target;
};
// src/components/PublishedPages.vue
var _sfc_setup$27 = PublishedPages_vue_vue_type_script_setup_true_lang_default.setup;
PublishedPages_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/PublishedPages.vue");
	return _sfc_setup$27 ? _sfc_setup$27(props, ctx) : void 0;
};
var PublishedPages_default = /*#__PURE__*/ _plugin_vue_export_helper_default(PublishedPages_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-1d668f2d"]]);
// src/account/my-account-copy.ts
var messages$2 = {
	th: {
		title: "บัญชีของฉัน",
		avatar: "รูปโปรไฟล์",
		changeAvatar: "เปลี่ยนรูปโปรไฟล์",
		memberSince: "สมาชิกตั้งแต่",
		verificationUnknown: "ยังไม่มีข้อมูลการยืนยัน",
		verified: "ยืนยันแล้ว",
		unverified: "ยังไม่ยืนยัน",
		sampleMember: "สมาชิกทั่วไป",
		personal: "ข้อมูลส่วนตัว",
		displayName: "ชื่อที่แสดง",
		username: "ชื่อผู้ใช้",
		email: "อีเมล",
		phone: "เบอร์โทรศัพท์",
		unavailable: "ไม่มีข้อมูล",
		security: "ความปลอดภัย",
		password: "เปลี่ยนรหัสผ่าน",
		passwordHint: "จัดการรหัสผ่านของคุณ",
		twoFactor: "การยืนยันตัวตนสองขั้นตอน",
		twoFactorHint: "เพิ่มการยืนยันเมื่อเข้าสู่ระบบ",
		connections: "บัญชีที่เชื่อมต่อ",
		connectionsHint: "Google, Discord และ Apple",
		devices: "อุปกรณ์และเซสชัน",
		devicesHint: "ตรวจสอบอุปกรณ์ที่เข้าสู่ระบบ",
		signOutEverywhere: "ออกจากระบบทุกอุปกรณ์",
		general: "การตั้งค่าทั่วไป",
		language: "ภาษา",
		appearance: "รูปแบบการแสดงผล",
		light: "สว่าง",
		dark: "มืด",
		system: "ตามระบบ",
		notifications: "การแจ้งเตือน",
		orderAlerts: "สถานะคำสั่งซื้อ",
		walletAlerts: "กระเป๋าเงินและธุรกรรม",
		securityAlerts: "ความปลอดภัยของบัญชี",
		requiredAlerts: "เปิดเสมอเพื่อความปลอดภัยของบัญชี",
		newsAlerts: "ข่าวสารเกม",
		promotionAlerts: "โปรโมชัน",
		emailAlerts: "แจ้งเตือนทางอีเมล",
		pushAlerts: "แจ้งเตือนผ่านอุปกรณ์",
		privacy: "ความเป็นส่วนตัวและการจัดการบัญชี",
		privacySettings: "การตั้งค่าความเป็นส่วนตัว",
		terms: "ข้อกำหนดการให้บริการ",
		privacyPolicy: "นโยบายความเป็นส่วนตัว",
		copyData: "ขอสำเนาข้อมูลส่วนตัว",
		closeAccount: "ขอปิดบัญชี",
		logout: "ออกจากระบบ",
		save: "บันทึกการเปลี่ยนแปลง",
		saving: "กำลังบันทึก…",
		saved: "บันทึกการเปลี่ยนแปลงแล้ว",
		error: "ทำรายการไม่สำเร็จ ลองอีกครั้ง",
		retry: "ลองอีกครั้ง",
		nameInvalid: "กรอกชื่อที่แสดงให้ถูกต้อง",
		phoneInvalid: "กรอกหมายเลขโทรศัพท์ให้ถูกต้อง",
		preview: "บัญชีตัวอย่าง",
		testCredit: "เครดิต TEST",
		orders: "คำสั่งซื้อ",
		points: "คะแนนสะสม",
		spent: "ยอดใช้จ่ายสะสม",
		deposit: "เติมเครดิต",
		orderHistory: "ประวัติคำสั่งซื้อ",
		transactions: "ประวัติธุรกรรม",
		favorites: "รายการโปรด",
		rewards: "คูปองและสิทธิพิเศษ",
		support: "ติดต่อฝ่ายช่วยเหลือ",
		baht: "บาท (THB)",
		chooseImage: "เลือกรูป",
		removeImage: "นำรูปออก",
		invalidImage: "เลือกรูป JPG, PNG หรือ WebP ขนาดไม่เกิน 2 MB",
		savePartial: "บันทึกการตั้งค่าแล้ว โปรดลองบันทึกข้อมูลส่วนตัวอีกครั้ง",
		confirmAction: "ยืนยัน",
		liveUnavailable: "ทดลองใช้ได้ในบัญชีตัวอย่าง",
		connectProvider: "เชื่อมต่อ",
		disconnectProvider: "ยกเลิกการเชื่อมต่อ",
		confirmDisconnect: "ยกเลิกการเชื่อมต่อบัญชีนี้ใช่ไหม",
		connectedProvider: "เชื่อมต่อแล้ว",
		disconnectedProvider: "ยังไม่เชื่อมต่อ",
		enableTwoFactor: "เปิดใช้งาน 2FA",
		disableTwoFactor: "ปิดใช้งาน 2FA",
		twoFactorEnabled: "เปิดการยืนยันตัวตนสองขั้นตอนแล้ว",
		twoFactorDisabled: "ปิดการยืนยันตัวตนสองขั้นตอนอยู่",
		signOutEverywhereConfirm: "ออกจากระบบทุกอุปกรณ์ รวมถึงเครื่องนี้ใช่ไหม",
		revokeSessionConfirm: "ออกจากระบบเซสชันนี้ใช่ไหม",
		revokeOthersConfirm: "ออกจากระบบทุกเซสชันยกเว้นเครื่องนี้ใช่ไหม",
		requestCopyConfirm: "ขอสำเนาข้อมูลส่วนตัวใช่ไหม",
		requestCloseConfirm: "ส่งคำขอปิดบัญชีใช่ไหม",
		requestSupport: "ติดต่อฝ่ายช่วยเหลือเพื่อส่งคำขอนี้",
		previewNoWrites: "การเปลี่ยนแปลงมีผลในบัญชีตัวอย่างนี้เท่านั้น",
		securityLoadFailed: "โหลดเซสชันหรือประวัติการเข้าสู่ระบบไม่สำเร็จ โปรดลองอีกครั้ง",
		confirmPasswordLength: "ใช้รหัสผ่านใหม่อย่างน้อย 10 อักขระ",
		verificationState: "สถานะการยืนยันบัญชี",
		sampleLogout: "ออกจากบัญชีตัวอย่างแล้ว",
		avatarHint: "รูปจะแสดงในบัญชีตัวอย่างบนอุปกรณ์นี้เท่านั้น",
		additionalNotifications: "การแจ้งเตือนเพิ่มเติม"
	},
	en: {
		title: "My account",
		avatar: "Profile photo",
		changeAvatar: "Change profile photo",
		memberSince: "Member since",
		verificationUnknown: "Verification status unavailable",
		verified: "Verified",
		unverified: "Unverified",
		sampleMember: "Standard member",
		personal: "Personal information",
		displayName: "Display name",
		username: "Username",
		email: "Email",
		phone: "Phone number",
		unavailable: "Unavailable",
		security: "Security",
		password: "Change password",
		passwordHint: "Manage your account password",
		twoFactor: "Two-factor authentication",
		twoFactorHint: "Add a verification step at sign-in",
		connections: "Linked accounts",
		connectionsHint: "Google, Discord and Apple",
		devices: "Devices and sessions",
		devicesHint: "Review devices signed in to your account",
		signOutEverywhere: "Sign out of all devices",
		general: "General settings",
		language: "Language",
		appearance: "Appearance",
		light: "Light",
		dark: "Dark",
		system: "System",
		notifications: "Notifications",
		orderAlerts: "Order updates",
		walletAlerts: "Wallet and transactions",
		securityAlerts: "Account security",
		requiredAlerts: "Always on for your account security",
		newsAlerts: "Game news",
		promotionAlerts: "Promotions",
		emailAlerts: "Email notifications",
		pushAlerts: "Push notifications",
		privacy: "Privacy and account management",
		privacySettings: "Privacy settings",
		terms: "Terms of service",
		privacyPolicy: "Privacy policy",
		copyData: "Request a copy of my data",
		closeAccount: "Request account closure",
		logout: "Sign out",
		save: "Save changes",
		saving: "Saving…",
		saved: "Your changes were saved",
		error: "Something went wrong. Try again.",
		retry: "Try again",
		nameInvalid: "Enter a valid display name.",
		phoneInvalid: "Enter a valid phone number.",
		preview: "Interactive preview",
		testCredit: "TEST credit",
		orders: "Orders",
		points: "Loyalty points",
		spent: "Total spending",
		deposit: "Add credit",
		orderHistory: "Order history",
		transactions: "Transaction history",
		favorites: "Favorites",
		rewards: "Coupons and rewards",
		support: "Contact support",
		baht: "Thai baht (THB)",
		chooseImage: "Choose photo",
		removeImage: "Remove photo",
		invalidImage: "Choose a JPG, PNG or WebP image up to 2 MB.",
		savePartial: "Your preferences were saved. Please try saving your personal information again.",
		confirmAction: "Confirm",
		liveUnavailable: "Available in the interactive preview",
		connectProvider: "Connect",
		disconnectProvider: "Disconnect",
		confirmDisconnect: "Disconnect this linked account?",
		connectedProvider: "Connected",
		disconnectedProvider: "Not connected",
		enableTwoFactor: "Enable 2FA",
		disableTwoFactor: "Disable 2FA",
		twoFactorEnabled: "Two-factor authentication is enabled.",
		twoFactorDisabled: "Two-factor authentication is off.",
		signOutEverywhereConfirm: "Sign out of all sessions, including this device?",
		revokeSessionConfirm: "Sign out of this session?",
		revokeOthersConfirm: "Sign out of every other session?",
		requestCopyConfirm: "Request a copy of your personal data?",
		requestCloseConfirm: "Request account closure?",
		requestSupport: "Contact support to submit this request.",
		previewNoWrites: "Changes apply only to this interactive preview.",
		securityLoadFailed: "Could not load sessions or login events. Try again.",
		confirmPasswordLength: "Use at least 10 characters for the new password.",
		verificationState: "Account verification status",
		sampleLogout: "Signed out of the sample account.",
		avatarHint: "Your photo appears only in this preview on this device.",
		additionalNotifications: "Additional notifications"
	},
	"zh-hans": {
		title: "我的账户",
		avatar: "个人头像",
		changeAvatar: "更换头像",
		memberSince: "注册于",
		verificationUnknown: "暂无验证状态",
		verified: "已验证",
		unverified: "未验证",
		sampleMember: "普通会员",
		personal: "个人信息",
		displayName: "显示名称",
		username: "用户名",
		email: "邮箱",
		phone: "手机号码",
		unavailable: "暂无信息",
		security: "账户安全",
		password: "更改密码",
		passwordHint: "管理账户密码",
		twoFactor: "双重验证",
		twoFactorHint: "登录时增加验证步骤",
		connections: "关联账户",
		connectionsHint: "Google、Discord 和 Apple",
		devices: "设备和会话",
		devicesHint: "查看已登录账户的设备",
		signOutEverywhere: "退出所有设备",
		general: "常规设置",
		language: "语言",
		appearance: "外观",
		light: "浅色",
		dark: "深色",
		system: "跟随系统",
		notifications: "通知",
		orderAlerts: "订单动态",
		walletAlerts: "钱包和交易",
		securityAlerts: "账户安全",
		requiredAlerts: "始终开启以保护账户安全",
		newsAlerts: "游戏资讯",
		promotionAlerts: "优惠活动",
		emailAlerts: "邮件通知",
		pushAlerts: "推送通知",
		privacy: "隐私与账户管理",
		privacySettings: "隐私设置",
		terms: "服务条款",
		privacyPolicy: "隐私政策",
		copyData: "申请个人数据副本",
		closeAccount: "申请关闭账户",
		logout: "退出登录",
		save: "保存更改",
		saving: "正在保存…",
		saved: "更改已保存",
		error: "操作未成功，请重试。",
		retry: "重试",
		nameInvalid: "请输入有效的显示名称。",
		phoneInvalid: "请输入有效的手机号码。",
		preview: "交互预览",
		testCredit: "测试余额 (TEST)",
		orders: "订单",
		points: "会员积分",
		spent: "累计消费",
		deposit: "充值",
		orderHistory: "订单记录",
		transactions: "交易记录",
		favorites: "收藏夹",
		rewards: "优惠券与会员福利",
		support: "联系客服",
		baht: "泰铢 (THB)",
		chooseImage: "选择照片",
		removeImage: "移除照片",
		invalidImage: "请选择不超过 2 MB 的 JPG、PNG 或 WebP 图片。",
		savePartial: "偏好设置已保存，请重试保存个人信息。",
		confirmAction: "确认",
		liveUnavailable: "可在交互预览中试用",
		connectProvider: "关联",
		disconnectProvider: "解除关联",
		confirmDisconnect: "要解除此账户的关联吗？",
		connectedProvider: "已关联",
		disconnectedProvider: "未关联",
		enableTwoFactor: "开启双重验证",
		disableTwoFactor: "关闭双重验证",
		twoFactorEnabled: "双重验证已开启。",
		twoFactorDisabled: "双重验证已关闭。",
		signOutEverywhereConfirm: "要退出所有会话（包括此设备）吗？",
		revokeSessionConfirm: "要退出此会话吗？",
		revokeOthersConfirm: "要退出所有其他会话吗？",
		requestCopyConfirm: "要申请个人数据副本吗？",
		requestCloseConfirm: "要申请关闭账户吗？",
		requestSupport: "请联系客服提交此请求。",
		previewNoWrites: "更改仅在此交互预览中生效。",
		securityLoadFailed: "无法加载会话或登录记录，请重试。",
		confirmPasswordLength: "新密码至少需要 10 个字符。",
		verificationState: "账户验证状态",
		sampleLogout: "已退出示例账户。",
		avatarHint: "照片仅显示在此设备的预览中。",
		additionalNotifications: "更多通知设置"
	},
	"zh-hant": {
		title: "我的帳戶",
		avatar: "個人頭像",
		changeAvatar: "更換頭像",
		memberSince: "加入日期",
		verificationUnknown: "暫無驗證狀態",
		verified: "已驗證",
		unverified: "未驗證",
		sampleMember: "一般會員",
		personal: "個人資料",
		displayName: "顯示名稱",
		username: "使用者名稱",
		email: "電子郵件",
		phone: "手機號碼",
		unavailable: "暫無資料",
		security: "帳戶安全",
		password: "變更密碼",
		passwordHint: "管理帳戶密碼",
		twoFactor: "雙重驗證",
		twoFactorHint: "登入時增加驗證步驟",
		connections: "連結的帳戶",
		connectionsHint: "Google、Discord 和 Apple",
		devices: "裝置與工作階段",
		devicesHint: "檢視已登入帳戶的裝置",
		signOutEverywhere: "從所有裝置登出",
		general: "一般設定",
		language: "語言",
		appearance: "外觀",
		light: "淺色",
		dark: "深色",
		system: "依系統設定",
		notifications: "通知",
		orderAlerts: "訂單進度",
		walletAlerts: "錢包與交易",
		securityAlerts: "帳戶安全",
		requiredAlerts: "一律開啟以保護帳戶安全",
		newsAlerts: "遊戲消息",
		promotionAlerts: "優惠活動",
		emailAlerts: "電子郵件通知",
		pushAlerts: "推播通知",
		privacy: "隱私權與帳戶管理",
		privacySettings: "隱私權設定",
		terms: "服務條款",
		privacyPolicy: "隱私權政策",
		copyData: "申請個人資料副本",
		closeAccount: "申請關閉帳戶",
		logout: "登出",
		save: "儲存變更",
		saving: "正在儲存…",
		saved: "變更已儲存",
		error: "操作未成功，請再試一次。",
		retry: "再試一次",
		nameInvalid: "請輸入有效的顯示名稱。",
		phoneInvalid: "請輸入有效的手機號碼。",
		preview: "互動預覽",
		testCredit: "測試餘額 (TEST)",
		orders: "訂單",
		points: "會員點數",
		spent: "累計消費",
		deposit: "儲值",
		orderHistory: "訂單記錄",
		transactions: "交易記錄",
		favorites: "收藏清單",
		rewards: "優惠券與會員福利",
		support: "聯絡客服",
		baht: "泰銖 (THB)",
		chooseImage: "選擇照片",
		removeImage: "移除照片",
		invalidImage: "請選擇不超過 2 MB 的 JPG、PNG 或 WebP 圖片。",
		savePartial: "偏好設定已儲存，請重新儲存個人資料。",
		confirmAction: "確認",
		liveUnavailable: "可在互動預覽中試用",
		connectProvider: "連結",
		disconnectProvider: "解除連結",
		confirmDisconnect: "要解除此帳戶的連結嗎？",
		connectedProvider: "已連結",
		disconnectedProvider: "未連結",
		enableTwoFactor: "開啟雙重驗證",
		disableTwoFactor: "關閉雙重驗證",
		twoFactorEnabled: "雙重驗證已開啟。",
		twoFactorDisabled: "雙重驗證已關閉。",
		signOutEverywhereConfirm: "要結束所有工作階段（包含此裝置）嗎？",
		revokeSessionConfirm: "要結束此工作階段嗎？",
		revokeOthersConfirm: "要結束所有其他工作階段嗎？",
		requestCopyConfirm: "要申請個人資料副本嗎？",
		requestCloseConfirm: "要申請關閉帳戶嗎？",
		requestSupport: "請聯絡客服提交此申請。",
		previewNoWrites: "變更僅在此互動預覽中生效。",
		securityLoadFailed: "無法載入工作階段或登入記錄，請再試一次。",
		confirmPasswordLength: "新密碼至少需要 10 個字元。",
		verificationState: "帳戶驗證狀態",
		sampleLogout: "已從示範帳戶登出。",
		avatarHint: "照片僅顯示於此裝置的預覽中。",
		additionalNotifications: "更多通知設定"
	},
	ja: {
		title: "マイアカウント",
		avatar: "プロフィール画像",
		changeAvatar: "プロフィール画像を変更",
		memberSince: "登録日",
		verificationUnknown: "認証状況を取得できません",
		verified: "認証済み",
		unverified: "未認証",
		sampleMember: "一般会員",
		personal: "個人情報",
		displayName: "表示名",
		username: "ユーザー名",
		email: "メールアドレス",
		phone: "電話番号",
		unavailable: "利用できません",
		security: "セキュリティ",
		password: "パスワード変更",
		passwordHint: "アカウントのパスワードを管理",
		twoFactor: "二段階認証",
		twoFactorHint: "ログイン時の認証手順を追加",
		connections: "連携済みアカウント",
		connectionsHint: "Google、Discord、Apple",
		devices: "端末とセッション",
		devicesHint: "ログイン中の端末を確認",
		signOutEverywhere: "すべての端末からログアウト",
		general: "一般設定",
		language: "言語",
		appearance: "表示テーマ",
		light: "ライト",
		dark: "ダーク",
		system: "システム設定に従う",
		notifications: "通知",
		orderAlerts: "注文状況",
		walletAlerts: "ウォレットと取引",
		securityAlerts: "アカウントのセキュリティ",
		requiredAlerts: "アカウント保護のため常にオン",
		newsAlerts: "ゲームニュース",
		promotionAlerts: "キャンペーン",
		emailAlerts: "メール通知",
		pushAlerts: "プッシュ通知",
		privacy: "プライバシーとアカウント管理",
		privacySettings: "プライバシー設定",
		terms: "利用規約",
		privacyPolicy: "プライバシーポリシー",
		copyData: "個人データのコピーを請求",
		closeAccount: "アカウントの閉鎖を申請",
		logout: "ログアウト",
		save: "変更を保存",
		saving: "保存中…",
		saved: "変更を保存しました",
		error: "操作できませんでした。もう一度お試しください。",
		retry: "再試行",
		nameInvalid: "有効な表示名を入力してください。",
		phoneInvalid: "有効な電話番号を入力してください。",
		preview: "操作できるプレビュー",
		testCredit: "テスト用残高 (TEST)",
		orders: "注文",
		points: "会員ポイント",
		spent: "累計利用額",
		deposit: "残高をチャージ",
		orderHistory: "注文履歴",
		transactions: "取引履歴",
		favorites: "お気に入り",
		rewards: "クーポンと特典",
		support: "サポートに問い合わせる",
		baht: "タイバーツ (THB)",
		chooseImage: "画像を選択",
		removeImage: "画像を削除",
		invalidImage: "2 MB 以下の JPG、PNG、または WebP を選んでください。",
		savePartial: "環境設定を保存しました。個人情報の保存をもう一度お試しください。",
		confirmAction: "確認",
		liveUnavailable: "プレビューで試せます",
		connectProvider: "連携する",
		disconnectProvider: "連携を解除",
		confirmDisconnect: "このアカウントとの連携を解除しますか？",
		connectedProvider: "連携済み",
		disconnectedProvider: "未連携",
		enableTwoFactor: "二段階認証を有効にする",
		disableTwoFactor: "二段階認証を無効にする",
		twoFactorEnabled: "二段階認証は有効です。",
		twoFactorDisabled: "二段階認証は無効です。",
		signOutEverywhereConfirm: "この端末を含め、すべてのセッションからログアウトしますか？",
		revokeSessionConfirm: "このセッションからログアウトしますか？",
		revokeOthersConfirm: "他のすべてのセッションからログアウトしますか？",
		requestCopyConfirm: "個人データのコピーを請求しますか？",
		requestCloseConfirm: "アカウントの閉鎖を申請しますか？",
		requestSupport: "申請するにはサポートにお問い合わせください。",
		previewNoWrites: "変更はこのプレビュー内でのみ有効です。",
		securityLoadFailed: "セッションやログイン履歴を読み込めませんでした。もう一度お試しください。",
		confirmPasswordLength: "新しいパスワードは 10 文字以上にしてください。",
		verificationState: "アカウントの認証状況",
		sampleLogout: "サンプルアカウントからログアウトしました。",
		avatarHint: "画像はこの端末のプレビューにのみ表示されます。",
		additionalNotifications: "その他の通知設定"
	},
	ko: {
		title: "내 계정",
		avatar: "프로필 사진",
		changeAvatar: "프로필 사진 변경",
		memberSince: "가입일",
		verificationUnknown: "인증 상태를 확인할 수 없음",
		verified: "인증됨",
		unverified: "미인증",
		sampleMember: "일반 회원",
		personal: "개인정보",
		displayName: "표시 이름",
		username: "사용자 이름",
		email: "이메일",
		phone: "전화번호",
		unavailable: "정보 없음",
		security: "보안",
		password: "비밀번호 변경",
		passwordHint: "계정 비밀번호 관리",
		twoFactor: "2단계 인증",
		twoFactorHint: "로그인 시 인증 단계 추가",
		connections: "연결된 계정",
		connectionsHint: "Google, Discord 및 Apple",
		devices: "기기 및 세션",
		devicesHint: "계정에 로그인한 기기 확인",
		signOutEverywhere: "모든 기기에서 로그아웃",
		general: "일반 설정",
		language: "언어",
		appearance: "화면 테마",
		light: "라이트",
		dark: "다크",
		system: "시스템 설정 사용",
		notifications: "알림",
		orderAlerts: "주문 상태",
		walletAlerts: "지갑 및 거래",
		securityAlerts: "계정 보안",
		requiredAlerts: "계정 보호를 위해 항상 켜짐",
		newsAlerts: "게임 소식",
		promotionAlerts: "프로모션",
		emailAlerts: "이메일 알림",
		pushAlerts: "푸시 알림",
		privacy: "개인정보 보호 및 계정 관리",
		privacySettings: "개인정보 보호 설정",
		terms: "서비스 이용약관",
		privacyPolicy: "개인정보 처리방침",
		copyData: "내 데이터 사본 요청",
		closeAccount: "계정 폐쇄 요청",
		logout: "로그아웃",
		save: "변경사항 저장",
		saving: "저장 중…",
		saved: "변경사항을 저장했습니다",
		error: "문제가 발생했습니다. 다시 시도해 주세요.",
		retry: "다시 시도",
		nameInvalid: "올바른 표시 이름을 입력해 주세요.",
		phoneInvalid: "올바른 전화번호를 입력해 주세요.",
		preview: "미리보기 체험",
		testCredit: "테스트 잔액 (TEST)",
		orders: "주문",
		points: "적립 포인트",
		spent: "누적 사용 금액",
		deposit: "잔액 충전",
		orderHistory: "주문 내역",
		transactions: "거래 내역",
		favorites: "즐겨찾기",
		rewards: "쿠폰 및 혜택",
		support: "고객지원에 문의",
		baht: "태국 바트 (THB)",
		chooseImage: "사진 선택",
		removeImage: "사진 제거",
		invalidImage: "2 MB 이하의 JPG, PNG 또는 WebP 이미지를 선택해 주세요.",
		savePartial: "환경설정을 저장했습니다. 개인정보 저장을 다시 시도해 주세요.",
		confirmAction: "확인",
		liveUnavailable: "미리보기에서 체험할 수 있습니다",
		connectProvider: "연결",
		disconnectProvider: "연결 해제",
		confirmDisconnect: "이 계정의 연결을 해제하시겠어요?",
		connectedProvider: "연결됨",
		disconnectedProvider: "연결되지 않음",
		enableTwoFactor: "2단계 인증 켜기",
		disableTwoFactor: "2단계 인증 끄기",
		twoFactorEnabled: "2단계 인증이 켜져 있습니다.",
		twoFactorDisabled: "2단계 인증이 꺼져 있습니다.",
		signOutEverywhereConfirm: "이 기기를 포함한 모든 세션에서 로그아웃하시겠어요?",
		revokeSessionConfirm: "이 세션에서 로그아웃하시겠어요?",
		revokeOthersConfirm: "다른 모든 세션에서 로그아웃하시겠어요?",
		requestCopyConfirm: "개인정보 사본을 요청하시겠어요?",
		requestCloseConfirm: "계정 폐쇄를 요청하시겠어요?",
		requestSupport: "요청을 제출하려면 고객지원에 문의해 주세요.",
		previewNoWrites: "변경사항은 이 미리보기에서만 적용됩니다.",
		securityLoadFailed: "세션 또는 로그인 기록을 불러오지 못했습니다. 다시 시도해 주세요.",
		confirmPasswordLength: "새 비밀번호는 10자 이상이어야 합니다.",
		verificationState: "계정 인증 상태",
		sampleLogout: "샘플 계정에서 로그아웃했습니다.",
		avatarHint: "사진은 이 기기의 미리보기에서만 표시됩니다.",
		additionalNotifications: "추가 알림 설정"
	},
	id: {
		title: "Akun saya",
		avatar: "Foto profil",
		changeAvatar: "Ganti foto profil",
		memberSince: "Anggota sejak",
		verificationUnknown: "Status verifikasi tidak tersedia",
		verified: "Terverifikasi",
		unverified: "Belum terverifikasi",
		sampleMember: "Anggota reguler",
		personal: "Informasi pribadi",
		displayName: "Nama tampilan",
		username: "Nama pengguna",
		email: "Email",
		phone: "Nomor telepon",
		unavailable: "Tidak tersedia",
		security: "Keamanan",
		password: "Ubah kata sandi",
		passwordHint: "Kelola kata sandi akun",
		twoFactor: "Autentikasi dua faktor",
		twoFactorHint: "Tambahkan langkah verifikasi saat masuk",
		connections: "Akun tertaut",
		connectionsHint: "Google, Discord, dan Apple",
		devices: "Perangkat dan sesi",
		devicesHint: "Lihat perangkat yang masuk ke akun Anda",
		signOutEverywhere: "Keluar dari semua perangkat",
		general: "Pengaturan umum",
		language: "Bahasa",
		appearance: "Tampilan",
		light: "Terang",
		dark: "Gelap",
		system: "Ikuti sistem",
		notifications: "Notifikasi",
		orderAlerts: "Status pesanan",
		walletAlerts: "Dompet dan transaksi",
		securityAlerts: "Keamanan akun",
		requiredAlerts: "Selalu aktif untuk melindungi akun Anda",
		newsAlerts: "Berita gim",
		promotionAlerts: "Promosi",
		emailAlerts: "Notifikasi email",
		pushAlerts: "Notifikasi push",
		privacy: "Privasi dan pengelolaan akun",
		privacySettings: "Pengaturan privasi",
		terms: "Ketentuan layanan",
		privacyPolicy: "Kebijakan privasi",
		copyData: "Minta salinan data saya",
		closeAccount: "Ajukan penutupan akun",
		logout: "Keluar",
		save: "Simpan perubahan",
		saving: "Menyimpan…",
		saved: "Perubahan Anda telah disimpan",
		error: "Terjadi masalah. Coba lagi.",
		retry: "Coba lagi",
		nameInvalid: "Masukkan nama tampilan yang valid.",
		phoneInvalid: "Masukkan nomor telepon yang valid.",
		preview: "Pratinjau interaktif",
		testCredit: "Saldo uji (TEST)",
		orders: "Pesanan",
		points: "Poin loyalitas",
		spent: "Total pengeluaran",
		deposit: "Isi saldo",
		orderHistory: "Riwayat pesanan",
		transactions: "Riwayat transaksi",
		favorites: "Favorit",
		rewards: "Kupon dan hadiah",
		support: "Hubungi dukungan",
		baht: "Baht Thailand (THB)",
		chooseImage: "Pilih foto",
		removeImage: "Hapus foto",
		invalidImage: "Pilih gambar JPG, PNG, atau WebP berukuran maksimal 2 MB.",
		savePartial: "Preferensi Anda telah disimpan. Coba simpan kembali informasi pribadi Anda.",
		confirmAction: "Konfirmasi",
		liveUnavailable: "Tersedia di pratinjau interaktif",
		connectProvider: "Tautkan",
		disconnectProvider: "Putuskan tautan",
		confirmDisconnect: "Putuskan tautan akun ini?",
		connectedProvider: "Tertaut",
		disconnectedProvider: "Belum tertaut",
		enableTwoFactor: "Aktifkan 2FA",
		disableTwoFactor: "Nonaktifkan 2FA",
		twoFactorEnabled: "Autentikasi dua faktor aktif.",
		twoFactorDisabled: "Autentikasi dua faktor nonaktif.",
		signOutEverywhereConfirm: "Keluar dari semua sesi, termasuk perangkat ini?",
		revokeSessionConfirm: "Keluar dari sesi ini?",
		revokeOthersConfirm: "Keluar dari semua sesi lain?",
		requestCopyConfirm: "Minta salinan data pribadi Anda?",
		requestCloseConfirm: "Ajukan penutupan akun?",
		requestSupport: "Hubungi dukungan untuk mengirim permintaan ini.",
		previewNoWrites: "Perubahan hanya berlaku di pratinjau interaktif ini.",
		securityLoadFailed: "Sesi atau riwayat masuk gagal dimuat. Coba lagi.",
		confirmPasswordLength: "Gunakan setidaknya 10 karakter untuk kata sandi baru.",
		verificationState: "Status verifikasi akun",
		sampleLogout: "Anda telah keluar dari akun contoh.",
		avatarHint: "Foto Anda hanya muncul di pratinjau pada perangkat ini.",
		additionalNotifications: "Notifikasi tambahan"
	},
	ms: {
		title: "Akaun saya",
		avatar: "Gambar profil",
		changeAvatar: "Tukar gambar profil",
		memberSince: "Ahli sejak",
		verificationUnknown: "Status pengesahan tidak tersedia",
		verified: "Disahkan",
		unverified: "Belum disahkan",
		sampleMember: "Ahli biasa",
		personal: "Maklumat peribadi",
		displayName: "Nama paparan",
		username: "Nama pengguna",
		email: "E-mel",
		phone: "Nombor telefon",
		unavailable: "Tidak tersedia",
		security: "Keselamatan",
		password: "Tukar kata laluan",
		passwordHint: "Urus kata laluan akaun anda",
		twoFactor: "Pengesahan dua faktor",
		twoFactorHint: "Tambah langkah pengesahan semasa log masuk",
		connections: "Akaun terpaut",
		connectionsHint: "Google, Discord dan Apple",
		devices: "Peranti dan sesi",
		devicesHint: "Semak peranti yang dilog masuk ke akaun anda",
		signOutEverywhere: "Log keluar daripada semua peranti",
		general: "Tetapan umum",
		language: "Bahasa",
		appearance: "Rupa",
		light: "Cerah",
		dark: "Gelap",
		system: "Ikut sistem",
		notifications: "Pemberitahuan",
		orderAlerts: "Status pesanan",
		walletAlerts: "Dompet dan transaksi",
		securityAlerts: "Keselamatan akaun",
		requiredAlerts: "Sentiasa dihidupkan untuk melindungi akaun anda",
		newsAlerts: "Berita permainan",
		promotionAlerts: "Promosi",
		emailAlerts: "Pemberitahuan e-mel",
		pushAlerts: "Pemberitahuan tolak",
		privacy: "Privasi dan pengurusan akaun",
		privacySettings: "Tetapan privasi",
		terms: "Terma perkhidmatan",
		privacyPolicy: "Dasar privasi",
		copyData: "Minta salinan data saya",
		closeAccount: "Mohon penutupan akaun",
		logout: "Log keluar",
		save: "Simpan perubahan",
		saving: "Sedang menyimpan…",
		saved: "Perubahan anda disimpan",
		error: "Operasi gagal. Cuba lagi.",
		retry: "Cuba lagi",
		nameInvalid: "Masukkan nama paparan yang sah.",
		phoneInvalid: "Masukkan nombor telefon yang sah.",
		preview: "Pratonton interaktif",
		testCredit: "Baki ujian (TEST)",
		orders: "Pesanan",
		points: "Mata ganjaran",
		spent: "Jumlah perbelanjaan",
		deposit: "Tambah nilai",
		orderHistory: "Sejarah pesanan",
		transactions: "Sejarah transaksi",
		favorites: "Kegemaran",
		rewards: "Kupon dan ganjaran",
		support: "Hubungi khidmat sokongan",
		baht: "Baht Thailand (THB)",
		chooseImage: "Pilih gambar",
		removeImage: "Buang gambar",
		invalidImage: "Pilih imej JPG, PNG atau WebP sehingga 2 MB.",
		savePartial: "Keutamaan anda telah disimpan. Cuba simpan semula maklumat peribadi anda.",
		confirmAction: "Sahkan",
		liveUnavailable: "Tersedia dalam pratonton interaktif",
		connectProvider: "Pautkan",
		disconnectProvider: "Nyahpaut",
		confirmDisconnect: "Nyahpaut akaun ini?",
		connectedProvider: "Terpaut",
		disconnectedProvider: "Belum terpaut",
		enableTwoFactor: "Aktifkan 2FA",
		disableTwoFactor: "Nyahaktifkan 2FA",
		twoFactorEnabled: "Pengesahan dua faktor diaktifkan.",
		twoFactorDisabled: "Pengesahan dua faktor dinyahaktifkan.",
		signOutEverywhereConfirm: "Log keluar daripada semua sesi, termasuk peranti ini?",
		revokeSessionConfirm: "Log keluar daripada sesi ini?",
		revokeOthersConfirm: "Log keluar daripada semua sesi lain?",
		requestCopyConfirm: "Minta salinan data peribadi anda?",
		requestCloseConfirm: "Mohon penutupan akaun?",
		requestSupport: "Hubungi khidmat sokongan untuk menghantar permintaan ini.",
		previewNoWrites: "Perubahan hanya terpakai dalam pratonton interaktif ini.",
		securityLoadFailed: "Sesi atau sejarah log masuk tidak dapat dimuatkan. Cuba lagi.",
		confirmPasswordLength: "Gunakan sekurang-kurangnya 10 aksara untuk kata laluan baharu.",
		verificationState: "Status pengesahan akaun",
		sampleLogout: "Anda telah log keluar daripada akaun contoh.",
		avatarHint: "Gambar anda hanya kelihatan dalam pratonton pada peranti ini.",
		additionalNotifications: "Pemberitahuan tambahan"
	},
	vi: {
		title: "Tài khoản của tôi",
		avatar: "Ảnh hồ sơ",
		changeAvatar: "Đổi ảnh hồ sơ",
		memberSince: "Tham gia từ",
		verificationUnknown: "Chưa có thông tin xác minh",
		verified: "Đã xác minh",
		unverified: "Chưa xác minh",
		sampleMember: "Thành viên thường",
		personal: "Thông tin cá nhân",
		displayName: "Tên hiển thị",
		username: "Tên người dùng",
		email: "Email",
		phone: "Số điện thoại",
		unavailable: "Không có thông tin",
		security: "Bảo mật",
		password: "Đổi mật khẩu",
		passwordHint: "Quản lý mật khẩu tài khoản",
		twoFactor: "Xác thực hai yếu tố",
		twoFactorHint: "Thêm bước xác minh khi đăng nhập",
		connections: "Tài khoản liên kết",
		connectionsHint: "Google, Discord và Apple",
		devices: "Thiết bị và phiên đăng nhập",
		devicesHint: "Xem các thiết bị đã đăng nhập vào tài khoản",
		signOutEverywhere: "Đăng xuất khỏi mọi thiết bị",
		general: "Cài đặt chung",
		language: "Ngôn ngữ",
		appearance: "Giao diện",
		light: "Sáng",
		dark: "Tối",
		system: "Theo hệ thống",
		notifications: "Thông báo",
		orderAlerts: "Cập nhật đơn hàng",
		walletAlerts: "Ví và giao dịch",
		securityAlerts: "Bảo mật tài khoản",
		requiredAlerts: "Luôn bật để bảo vệ tài khoản của bạn",
		newsAlerts: "Tin tức trò chơi",
		promotionAlerts: "Khuyến mãi",
		emailAlerts: "Thông báo qua email",
		pushAlerts: "Thông báo đẩy",
		privacy: "Quyền riêng tư và quản lý tài khoản",
		privacySettings: "Cài đặt quyền riêng tư",
		terms: "Điều khoản dịch vụ",
		privacyPolicy: "Chính sách quyền riêng tư",
		copyData: "Yêu cầu bản sao dữ liệu của tôi",
		closeAccount: "Yêu cầu đóng tài khoản",
		logout: "Đăng xuất",
		save: "Lưu thay đổi",
		saving: "Đang lưu…",
		saved: "Đã lưu thay đổi",
		error: "Đã xảy ra lỗi. Hãy thử lại.",
		retry: "Thử lại",
		nameInvalid: "Nhập tên hiển thị hợp lệ.",
		phoneInvalid: "Nhập số điện thoại hợp lệ.",
		preview: "Bản xem trước tương tác",
		testCredit: "Số dư thử nghiệm (TEST)",
		orders: "Đơn hàng",
		points: "Điểm tích lũy",
		spent: "Tổng chi tiêu",
		deposit: "Nạp tiền",
		orderHistory: "Lịch sử đơn hàng",
		transactions: "Lịch sử giao dịch",
		favorites: "Yêu thích",
		rewards: "Phiếu giảm giá và ưu đãi",
		support: "Liên hệ bộ phận hỗ trợ",
		baht: "Baht Thái Lan (THB)",
		chooseImage: "Chọn ảnh",
		removeImage: "Xóa ảnh",
		invalidImage: "Chọn ảnh JPG, PNG hoặc WebP tối đa 2 MB.",
		savePartial: "Đã lưu tùy chọn. Hãy thử lưu lại thông tin cá nhân của bạn.",
		confirmAction: "Xác nhận",
		liveUnavailable: "Có trong bản xem trước tương tác",
		connectProvider: "Liên kết",
		disconnectProvider: "Hủy liên kết",
		confirmDisconnect: "Hủy liên kết tài khoản này?",
		connectedProvider: "Đã liên kết",
		disconnectedProvider: "Chưa liên kết",
		enableTwoFactor: "Bật xác thực hai yếu tố",
		disableTwoFactor: "Tắt xác thực hai yếu tố",
		twoFactorEnabled: "Xác thực hai yếu tố đang bật.",
		twoFactorDisabled: "Xác thực hai yếu tố đang tắt.",
		signOutEverywhereConfirm: "Đăng xuất khỏi mọi phiên, bao gồm cả thiết bị này?",
		revokeSessionConfirm: "Đăng xuất khỏi phiên này?",
		revokeOthersConfirm: "Đăng xuất khỏi mọi phiên khác?",
		requestCopyConfirm: "Yêu cầu bản sao dữ liệu cá nhân của bạn?",
		requestCloseConfirm: "Yêu cầu đóng tài khoản?",
		requestSupport: "Liên hệ bộ phận hỗ trợ để gửi yêu cầu này.",
		previewNoWrites: "Thay đổi chỉ áp dụng trong bản xem trước tương tác này.",
		securityLoadFailed: "Không thể tải phiên hoặc lịch sử đăng nhập. Hãy thử lại.",
		confirmPasswordLength: "Mật khẩu mới phải có ít nhất 10 ký tự.",
		verificationState: "Trạng thái xác minh tài khoản",
		sampleLogout: "Đã đăng xuất khỏi tài khoản mẫu.",
		avatarHint: "Ảnh của bạn chỉ hiển thị trong bản xem trước trên thiết bị này.",
		additionalNotifications: "Thông báo bổ sung"
	},
	es: {
		title: "Mi cuenta",
		avatar: "Foto de perfil",
		changeAvatar: "Cambiar foto de perfil",
		memberSince: "Miembro desde",
		verificationUnknown: "Estado de verificación no disponible",
		verified: "Verificado",
		unverified: "Sin verificar",
		sampleMember: "Miembro estándar",
		personal: "Información personal",
		displayName: "Nombre visible",
		username: "Nombre de usuario",
		email: "Correo electrónico",
		phone: "Teléfono",
		unavailable: "No disponible",
		security: "Seguridad",
		password: "Cambiar contraseña",
		passwordHint: "Gestiona la contraseña de tu cuenta",
		twoFactor: "Autenticación de dos factores",
		twoFactorHint: "Añade un paso de verificación al iniciar sesión",
		connections: "Cuentas vinculadas",
		connectionsHint: "Google, Discord y Apple",
		devices: "Dispositivos y sesiones",
		devicesHint: "Revisa los dispositivos con sesión iniciada en tu cuenta",
		signOutEverywhere: "Cerrar sesión en todos los dispositivos",
		general: "Ajustes generales",
		language: "Idioma",
		appearance: "Apariencia",
		light: "Claro",
		dark: "Oscuro",
		system: "Según el sistema",
		notifications: "Notificaciones",
		orderAlerts: "Estado de pedidos",
		walletAlerts: "Monedero y transacciones",
		securityAlerts: "Seguridad de la cuenta",
		requiredAlerts: "Siempre activadas para proteger tu cuenta",
		newsAlerts: "Noticias de juegos",
		promotionAlerts: "Promociones",
		emailAlerts: "Notificaciones por correo",
		pushAlerts: "Notificaciones push",
		privacy: "Privacidad y gestión de la cuenta",
		privacySettings: "Ajustes de privacidad",
		terms: "Condiciones del servicio",
		privacyPolicy: "Política de privacidad",
		copyData: "Solicitar una copia de mis datos",
		closeAccount: "Solicitar el cierre de la cuenta",
		logout: "Cerrar sesión",
		save: "Guardar cambios",
		saving: "Guardando…",
		saved: "Tus cambios se han guardado",
		error: "Ha ocurrido un error. Inténtalo de nuevo.",
		retry: "Inténtalo de nuevo",
		nameInvalid: "Escribe un nombre visible válido.",
		phoneInvalid: "Escribe un número de teléfono válido.",
		preview: "Vista previa interactiva",
		testCredit: "Saldo de prueba (TEST)",
		orders: "Pedidos",
		points: "Puntos de fidelidad",
		spent: "Gasto total",
		deposit: "Añadir saldo",
		orderHistory: "Historial de pedidos",
		transactions: "Historial de transacciones",
		favorites: "Favoritos",
		rewards: "Cupones y recompensas",
		support: "Contactar con soporte",
		baht: "Baht tailandés (THB)",
		chooseImage: "Elegir foto",
		removeImage: "Quitar foto",
		invalidImage: "Elige una imagen JPG, PNG o WebP de hasta 2 MB.",
		savePartial: "Se han guardado tus preferencias. Intenta guardar de nuevo tu información personal.",
		confirmAction: "Confirmar",
		liveUnavailable: "Disponible en la vista previa interactiva",
		connectProvider: "Vincular",
		disconnectProvider: "Desvincular",
		confirmDisconnect: "¿Desvincular esta cuenta?",
		connectedProvider: "Vinculada",
		disconnectedProvider: "Sin vincular",
		enableTwoFactor: "Activar la autenticación de dos factores",
		disableTwoFactor: "Desactivar la autenticación de dos factores",
		twoFactorEnabled: "La autenticación de dos factores está activada.",
		twoFactorDisabled: "La autenticación de dos factores está desactivada.",
		signOutEverywhereConfirm: "¿Cerrar todas las sesiones, incluida la de este dispositivo?",
		revokeSessionConfirm: "¿Cerrar esta sesión?",
		revokeOthersConfirm: "¿Cerrar todas las demás sesiones?",
		requestCopyConfirm: "¿Solicitar una copia de tus datos personales?",
		requestCloseConfirm: "¿Solicitar el cierre de la cuenta?",
		requestSupport: "Contacta con soporte para enviar esta solicitud.",
		previewNoWrites: "Los cambios solo se aplican a esta vista previa interactiva.",
		securityLoadFailed: "No se pudieron cargar las sesiones o el historial de acceso. Inténtalo de nuevo.",
		confirmPasswordLength: "Usa al menos 10 caracteres para la nueva contraseña.",
		verificationState: "Estado de verificación de la cuenta",
		sampleLogout: "Has cerrado sesión en la cuenta de muestra.",
		avatarHint: "Tu foto solo aparece en esta vista previa en este dispositivo.",
		additionalNotifications: "Notificaciones adicionales"
	},
	pt: {
		title: "Minha conta",
		avatar: "Foto de perfil",
		changeAvatar: "Alterar foto de perfil",
		memberSince: "Membro desde",
		verificationUnknown: "Status da verificação indisponível",
		verified: "Verificado",
		unverified: "Não verificado",
		sampleMember: "Membro padrão",
		personal: "Informações pessoais",
		displayName: "Nome de exibição",
		username: "Nome de usuário",
		email: "E-mail",
		phone: "Número de telefone",
		unavailable: "Indisponível",
		security: "Segurança",
		password: "Alterar senha",
		passwordHint: "Gerencie a senha da sua conta",
		twoFactor: "Autenticação de dois fatores",
		twoFactorHint: "Adicione uma etapa de verificação no acesso",
		connections: "Contas vinculadas",
		connectionsHint: "Google, Discord e Apple",
		devices: "Dispositivos e sessões",
		devicesHint: "Veja os dispositivos conectados à sua conta",
		signOutEverywhere: "Sair de todos os dispositivos",
		general: "Configurações gerais",
		language: "Idioma",
		appearance: "Aparência",
		light: "Claro",
		dark: "Escuro",
		system: "Usar tema do sistema",
		notifications: "Notificações",
		orderAlerts: "Atualizações de pedidos",
		walletAlerts: "Carteira e transações",
		securityAlerts: "Segurança da conta",
		requiredAlerts: "Sempre ativas para proteger sua conta",
		newsAlerts: "Notícias de jogos",
		promotionAlerts: "Promoções",
		emailAlerts: "Notificações por e-mail",
		pushAlerts: "Notificações push",
		privacy: "Privacidade e gerenciamento da conta",
		privacySettings: "Configurações de privacidade",
		terms: "Termos de serviço",
		privacyPolicy: "Política de privacidade",
		copyData: "Solicitar uma cópia dos meus dados",
		closeAccount: "Solicitar encerramento da conta",
		logout: "Sair",
		save: "Salvar alterações",
		saving: "Salvando…",
		saved: "Suas alterações foram salvas",
		error: "Algo deu errado. Tente novamente.",
		retry: "Tente novamente",
		nameInvalid: "Digite um nome de exibição válido.",
		phoneInvalid: "Digite um número de telefone válido.",
		preview: "Prévia interativa",
		testCredit: "Saldo de teste (TEST)",
		orders: "Pedidos",
		points: "Pontos de fidelidade",
		spent: "Total gasto",
		deposit: "Adicionar saldo",
		orderHistory: "Histórico de pedidos",
		transactions: "Histórico de transações",
		favorites: "Favoritos",
		rewards: "Cupons e recompensas",
		support: "Falar com o suporte",
		baht: "Baht tailandês (THB)",
		chooseImage: "Escolher foto",
		removeImage: "Remover foto",
		invalidImage: "Escolha uma imagem JPG, PNG ou WebP de até 2 MB.",
		savePartial: "Suas preferências foram salvas. Tente salvar suas informações pessoais novamente.",
		confirmAction: "Confirmar",
		liveUnavailable: "Disponível na prévia interativa",
		connectProvider: "Vincular",
		disconnectProvider: "Desvincular",
		confirmDisconnect: "Desvincular esta conta?",
		connectedProvider: "Vinculada",
		disconnectedProvider: "Não vinculada",
		enableTwoFactor: "Ativar a autenticação de dois fatores",
		disableTwoFactor: "Desativar a autenticação de dois fatores",
		twoFactorEnabled: "A autenticação de dois fatores está ativada.",
		twoFactorDisabled: "A autenticação de dois fatores está desativada.",
		signOutEverywhereConfirm: "Sair de todas as sessões, inclusive deste dispositivo?",
		revokeSessionConfirm: "Sair desta sessão?",
		revokeOthersConfirm: "Sair de todas as outras sessões?",
		requestCopyConfirm: "Solicitar uma cópia dos seus dados pessoais?",
		requestCloseConfirm: "Solicitar encerramento da conta?",
		requestSupport: "Fale com o suporte para enviar esta solicitação.",
		previewNoWrites: "As alterações se aplicam somente a esta prévia interativa.",
		securityLoadFailed: "Não foi possível carregar as sessões ou o histórico de acesso. Tente novamente.",
		confirmPasswordLength: "Use pelo menos 10 caracteres na nova senha.",
		verificationState: "Status de verificação da conta",
		sampleLogout: "Você saiu da conta de exemplo.",
		avatarHint: "Sua foto aparece somente na prévia deste dispositivo.",
		additionalNotifications: "Notificações adicionais"
	},
	fr: {
		title: "Mon compte",
		avatar: "Photo de profil",
		changeAvatar: "Modifier la photo de profil",
		memberSince: "Membre depuis",
		verificationUnknown: "Statut de vérification indisponible",
		verified: "Vérifié",
		unverified: "Non vérifié",
		sampleMember: "Membre standard",
		personal: "Informations personnelles",
		displayName: "Nom affiché",
		username: "Nom d’utilisateur",
		email: "Adresse e-mail",
		phone: "Numéro de téléphone",
		unavailable: "Indisponible",
		security: "Sécurité",
		password: "Modifier le mot de passe",
		passwordHint: "Gérez le mot de passe de votre compte",
		twoFactor: "Authentification à deux facteurs",
		twoFactorHint: "Ajoutez une étape de vérification à la connexion",
		connections: "Comptes associés",
		connectionsHint: "Google, Discord et Apple",
		devices: "Appareils et sessions",
		devicesHint: "Vérifiez quels appareils sont connectés à votre compte",
		signOutEverywhere: "Se déconnecter de tous les appareils",
		general: "Paramètres généraux",
		language: "Langue",
		appearance: "Apparence",
		light: "Clair",
		dark: "Sombre",
		system: "Utiliser le thème du système",
		notifications: "Notifications",
		orderAlerts: "Suivi des commandes",
		walletAlerts: "Portefeuille et transactions",
		securityAlerts: "Sécurité du compte",
		requiredAlerts: "Toujours activées pour protéger votre compte",
		newsAlerts: "Actualités des jeux",
		promotionAlerts: "Promotions",
		emailAlerts: "Notifications par e-mail",
		pushAlerts: "Notifications push",
		privacy: "Confidentialité et gestion du compte",
		privacySettings: "Paramètres de confidentialité",
		terms: "Conditions d’utilisation",
		privacyPolicy: "Politique de confidentialité",
		copyData: "Demander une copie de mes données",
		closeAccount: "Demander la fermeture du compte",
		logout: "Se déconnecter",
		save: "Enregistrer les modifications",
		saving: "Enregistrement…",
		saved: "Vos modifications ont été enregistrées",
		error: "Une erreur est survenue. Réessayez.",
		retry: "Réessayer",
		nameInvalid: "Saisissez un nom affiché valide.",
		phoneInvalid: "Saisissez un numéro de téléphone valide.",
		preview: "Aperçu interactif",
		testCredit: "Crédit de test (TEST)",
		orders: "Commandes",
		points: "Points de fidélité",
		spent: "Dépenses totales",
		deposit: "Ajouter du crédit",
		orderHistory: "Historique des commandes",
		transactions: "Historique des transactions",
		favorites: "Favoris",
		rewards: "Coupons et récompenses",
		support: "Contacter l’assistance",
		baht: "Baht thaïlandais (THB)",
		chooseImage: "Choisir une photo",
		removeImage: "Retirer la photo",
		invalidImage: "Choisissez une image JPG, PNG ou WebP de 2 Mo maximum.",
		savePartial: "Vos préférences ont été enregistrées. Réessayez d’enregistrer vos informations personnelles.",
		confirmAction: "Confirmer",
		liveUnavailable: "Disponible dans l’aperçu interactif",
		connectProvider: "Associer",
		disconnectProvider: "Dissocier",
		confirmDisconnect: "Dissocier ce compte ?",
		connectedProvider: "Associé",
		disconnectedProvider: "Non associé",
		enableTwoFactor: "Activer l’authentification à deux facteurs",
		disableTwoFactor: "Désactiver l’authentification à deux facteurs",
		twoFactorEnabled: "L’authentification à deux facteurs est activée.",
		twoFactorDisabled: "L’authentification à deux facteurs est désactivée.",
		signOutEverywhereConfirm: "Fermer toutes les sessions, y compris celle de cet appareil ?",
		revokeSessionConfirm: "Fermer cette session ?",
		revokeOthersConfirm: "Fermer toutes les autres sessions ?",
		requestCopyConfirm: "Demander une copie de vos données personnelles ?",
		requestCloseConfirm: "Demander la fermeture du compte ?",
		requestSupport: "Contactez l’assistance pour envoyer cette demande.",
		previewNoWrites: "Les modifications s’appliquent uniquement à cet aperçu interactif.",
		securityLoadFailed: "Impossible de charger les sessions ou l’historique de connexion. Réessayez.",
		confirmPasswordLength: "Utilisez au moins 10 caractères pour le nouveau mot de passe.",
		verificationState: "Statut de vérification du compte",
		sampleLogout: "Vous êtes déconnecté du compte d’exemple.",
		avatarHint: "Votre photo n’apparaît que dans l’aperçu sur cet appareil.",
		additionalNotifications: "Notifications supplémentaires"
	},
	de: {
		title: "Mein Konto",
		avatar: "Profilfoto",
		changeAvatar: "Profilfoto ändern",
		memberSince: "Mitglied seit",
		verificationUnknown: "Verifizierungsstatus nicht verfügbar",
		verified: "Verifiziert",
		unverified: "Nicht verifiziert",
		sampleMember: "Standardmitglied",
		personal: "Persönliche Daten",
		displayName: "Anzeigename",
		username: "Benutzername",
		email: "E-Mail-Adresse",
		phone: "Telefonnummer",
		unavailable: "Nicht verfügbar",
		security: "Sicherheit",
		password: "Passwort ändern",
		passwordHint: "Verwalte das Passwort für dein Konto",
		twoFactor: "Zwei-Faktor-Authentifizierung",
		twoFactorHint: "Füge bei der Anmeldung einen Prüfschritt hinzu",
		connections: "Verknüpfte Konten",
		connectionsHint: "Google, Discord und Apple",
		devices: "Geräte und Sitzungen",
		devicesHint: "Prüfe, welche Geräte in deinem Konto angemeldet sind",
		signOutEverywhere: "Auf allen Geräten abmelden",
		general: "Allgemeine Einstellungen",
		language: "Sprache",
		appearance: "Darstellung",
		light: "Hell",
		dark: "Dunkel",
		system: "Systemeinstellung",
		notifications: "Benachrichtigungen",
		orderAlerts: "Bestellstatus",
		walletAlerts: "Guthaben und Transaktionen",
		securityAlerts: "Kontosicherheit",
		requiredAlerts: "Zum Schutz deines Kontos immer aktiv",
		newsAlerts: "Spielenachrichten",
		promotionAlerts: "Angebote",
		emailAlerts: "E-Mail-Benachrichtigungen",
		pushAlerts: "Push-Benachrichtigungen",
		privacy: "Datenschutz und Kontoverwaltung",
		privacySettings: "Datenschutzeinstellungen",
		terms: "Nutzungsbedingungen",
		privacyPolicy: "Datenschutzerklärung",
		copyData: "Kopie meiner Daten anfordern",
		closeAccount: "Kontoschließung beantragen",
		logout: "Abmelden",
		save: "Änderungen speichern",
		saving: "Wird gespeichert…",
		saved: "Deine Änderungen wurden gespeichert",
		error: "Ein Fehler ist aufgetreten. Versuch es erneut.",
		retry: "Erneut versuchen",
		nameInvalid: "Gib einen gültigen Anzeigenamen ein.",
		phoneInvalid: "Gib eine gültige Telefonnummer ein.",
		preview: "Interaktive Vorschau",
		testCredit: "Testguthaben (TEST)",
		orders: "Bestellungen",
		points: "Treuepunkte",
		spent: "Gesamtausgaben",
		deposit: "Guthaben aufladen",
		orderHistory: "Bestellverlauf",
		transactions: "Transaktionsverlauf",
		favorites: "Favoriten",
		rewards: "Gutscheine und Prämien",
		support: "Support kontaktieren",
		baht: "Thailändischer Baht (THB)",
		chooseImage: "Foto auswählen",
		removeImage: "Foto entfernen",
		invalidImage: "Wähle eine JPG-, PNG- oder WebP-Datei bis 2 MB.",
		savePartial: "Deine Einstellungen wurden gespeichert. Versuche erneut, deine persönlichen Daten zu speichern.",
		confirmAction: "Bestätigen",
		liveUnavailable: "In der interaktiven Vorschau verfügbar",
		connectProvider: "Verknüpfen",
		disconnectProvider: "Verknüpfung aufheben",
		confirmDisconnect: "Verknüpfung mit diesem Konto aufheben?",
		connectedProvider: "Verknüpft",
		disconnectedProvider: "Nicht verknüpft",
		enableTwoFactor: "Zwei-Faktor-Authentifizierung aktivieren",
		disableTwoFactor: "Zwei-Faktor-Authentifizierung deaktivieren",
		twoFactorEnabled: "Die Zwei-Faktor-Authentifizierung ist aktiviert.",
		twoFactorDisabled: "Die Zwei-Faktor-Authentifizierung ist deaktiviert.",
		signOutEverywhereConfirm: "Alle Sitzungen einschließlich dieses Geräts beenden?",
		revokeSessionConfirm: "Diese Sitzung beenden?",
		revokeOthersConfirm: "Alle anderen Sitzungen beenden?",
		requestCopyConfirm: "Eine Kopie deiner persönlichen Daten anfordern?",
		requestCloseConfirm: "Kontoschließung beantragen?",
		requestSupport: "Wende dich für diesen Antrag an den Support.",
		previewNoWrites: "Änderungen gelten nur in dieser interaktiven Vorschau.",
		securityLoadFailed: "Sitzungen oder Anmeldeverlauf konnten nicht geladen werden. Versuch es erneut.",
		confirmPasswordLength: "Verwende für das neue Passwort mindestens 10 Zeichen.",
		verificationState: "Verifizierungsstatus des Kontos",
		sampleLogout: "Du bist vom Beispielkonto abgemeldet.",
		avatarHint: "Dein Foto erscheint nur in der Vorschau auf diesem Gerät.",
		additionalNotifications: "Weitere Benachrichtigungen"
	},
	ar: {
		title: "حسابي",
		avatar: "صورة الملف الشخصي",
		changeAvatar: "تغيير صورة الملف الشخصي",
		memberSince: "عضو منذ",
		verificationUnknown: "حالة التحقق غير متاحة",
		verified: "تم التحقق",
		unverified: "لم يتم التحقق",
		sampleMember: "عضو عادي",
		personal: "المعلومات الشخصية",
		displayName: "الاسم الظاهر",
		username: "اسم المستخدم",
		email: "البريد الإلكتروني",
		phone: "رقم الهاتف",
		unavailable: "غير متاح",
		security: "الأمان",
		password: "تغيير كلمة المرور",
		passwordHint: "إدارة كلمة مرور حسابك",
		twoFactor: "المصادقة الثنائية",
		twoFactorHint: "أضف خطوة تحقق عند تسجيل الدخول",
		connections: "الحسابات المرتبطة",
		connectionsHint: "Google وDiscord وApple",
		devices: "الأجهزة والجلسات",
		devicesHint: "راجع الأجهزة المتصلة بحسابك",
		signOutEverywhere: "تسجيل الخروج من جميع الأجهزة",
		general: "الإعدادات العامة",
		language: "اللغة",
		appearance: "المظهر",
		light: "فاتح",
		dark: "داكن",
		system: "حسب النظام",
		notifications: "الإشعارات",
		orderAlerts: "مستجدات الطلبات",
		walletAlerts: "المحفظة والمعاملات",
		securityAlerts: "أمان الحساب",
		requiredAlerts: "مفعّلة دائمًا لحماية حسابك",
		newsAlerts: "أخبار الألعاب",
		promotionAlerts: "العروض الترويجية",
		emailAlerts: "إشعارات البريد الإلكتروني",
		pushAlerts: "الإشعارات الفورية",
		privacy: "الخصوصية وإدارة الحساب",
		privacySettings: "إعدادات الخصوصية",
		terms: "شروط الخدمة",
		privacyPolicy: "سياسة الخصوصية",
		copyData: "طلب نسخة من بياناتي",
		closeAccount: "طلب إغلاق الحساب",
		logout: "تسجيل الخروج",
		save: "حفظ التغييرات",
		saving: "جارٍ الحفظ…",
		saved: "تم حفظ تغييراتك",
		error: "حدث خطأ. حاول مرة أخرى.",
		retry: "حاول مرة أخرى",
		nameInvalid: "أدخل اسمًا ظاهرًا صالحًا.",
		phoneInvalid: "أدخل رقم هاتف صالحًا.",
		preview: "معاينة تفاعلية",
		testCredit: "رصيد تجريبي (TEST)",
		orders: "الطلبات",
		points: "نقاط الولاء",
		spent: "إجمالي الإنفاق",
		deposit: "إضافة رصيد",
		orderHistory: "سجل الطلبات",
		transactions: "سجل المعاملات",
		favorites: "المفضلة",
		rewards: "القسائم والمكافآت",
		support: "التواصل مع الدعم",
		baht: "بات تايلاندي (THB)",
		chooseImage: "اختيار صورة",
		removeImage: "إزالة الصورة",
		invalidImage: "اختر صورة JPG أو PNG أو WebP بحجم لا يتجاوز 2 ميغابايت.",
		savePartial: "تم حفظ تفضيلاتك. حاول حفظ معلوماتك الشخصية مرة أخرى.",
		confirmAction: "تأكيد",
		liveUnavailable: "متاح في المعاينة التفاعلية",
		connectProvider: "ربط",
		disconnectProvider: "إلغاء الربط",
		confirmDisconnect: "هل تريد إلغاء ربط هذا الحساب؟",
		connectedProvider: "مرتبط",
		disconnectedProvider: "غير مرتبط",
		enableTwoFactor: "تفعيل المصادقة الثنائية",
		disableTwoFactor: "إيقاف المصادقة الثنائية",
		twoFactorEnabled: "المصادقة الثنائية مفعّلة.",
		twoFactorDisabled: "المصادقة الثنائية متوقفة.",
		signOutEverywhereConfirm: "هل تريد إنهاء جميع الجلسات، بما فيها جلسة هذا الجهاز؟",
		revokeSessionConfirm: "هل تريد إنهاء هذه الجلسة؟",
		revokeOthersConfirm: "هل تريد إنهاء جميع الجلسات الأخرى؟",
		requestCopyConfirm: "هل تريد طلب نسخة من بياناتك الشخصية؟",
		requestCloseConfirm: "هل تريد طلب إغلاق الحساب؟",
		requestSupport: "تواصل مع الدعم لتقديم هذا الطلب.",
		previewNoWrites: "تُطبَّق التغييرات في هذه المعاينة التفاعلية فقط.",
		securityLoadFailed: "تعذّر تحميل الجلسات أو سجل تسجيل الدخول. حاول مرة أخرى.",
		confirmPasswordLength: "استخدم 10 أحرف على الأقل لكلمة المرور الجديدة.",
		verificationState: "حالة التحقق من الحساب",
		sampleLogout: "تم تسجيل الخروج من الحساب التجريبي.",
		avatarHint: "تظهر صورتك في هذه المعاينة على هذا الجهاز فقط.",
		additionalNotifications: "إشعارات إضافية"
	}
};
function myAccountCopy(locale) {
	return messages$2[localeCode(locale)] ?? messages$2.th;
}
// src/services/sample-label.ts
var labels$1 = {
	th: {
		sample: "ข้อมูลตัวอย่าง · ภาพประกอบ",
		sync: "ซิงก์ล่าสุด",
		unavailable: "ยังไม่พร้อมให้บริการ",
		pending: "รอตรวจสอบก่อนเผยแพร่",
		priceReview: "กำลังตรวจสอบราคา",
		syncedPackages: "{count} แพ็กเกจ · รออนุมัติราคา"
	},
	en: {
		sample: "Sample data · Illustrative image",
		sync: "Last synced",
		unavailable: "Not yet available",
		pending: "Pending review before publishing",
		priceReview: "Price under review",
		syncedPackages: "{count} packages · retail approval pending"
	},
	"zh-hans": {
		sample: "示例数据 · 示意图片",
		sync: "最近同步",
		unavailable: "暂未提供",
		pending: "发布前待审核",
		priceReview: "价格审核中",
		syncedPackages: "{count} 个套餐 · 等待零售价审批"
	},
	"zh-hant": {
		sample: "範例資料 · 示意圖片",
		sync: "最近同步",
		unavailable: "尚未提供",
		pending: "發布前待審核",
		priceReview: "價格審核中",
		syncedPackages: "{count} 個方案 · 等待零售價審核"
	},
	ja: {
		sample: "サンプルデータ · イメージ画像",
		sync: "最終同期",
		unavailable: "現在ご利用いただけません",
		pending: "公開前の確認待ち",
		priceReview: "価格を確認中",
		syncedPackages: "{count} パッケージ · 販売価格の承認待ち"
	},
	ko: {
		sample: "샘플 데이터 · 참고 이미지",
		sync: "마지막 동기화",
		unavailable: "아직 이용할 수 없습니다",
		pending: "게시 전 검토 대기 중",
		priceReview: "가격 검토 중",
		syncedPackages: "{count}개 패키지 · 판매가 승인 대기 중"
	},
	id: {
		sample: "Data contoh · Gambar ilustrasi",
		sync: "Terakhir disinkronkan",
		unavailable: "Belum tersedia",
		pending: "Menunggu tinjauan sebelum diterbitkan",
		priceReview: "Harga sedang ditinjau",
		syncedPackages: "{count} paket · menunggu persetujuan harga jual"
	},
	ms: {
		sample: "Data contoh · Gambar ilustrasi",
		sync: "Kali terakhir disegerakkan",
		unavailable: "Belum tersedia",
		pending: "Menunggu semakan sebelum diterbitkan",
		priceReview: "Harga sedang disemak",
		syncedPackages: "{count} pakej · menunggu kelulusan harga runcit"
	},
	vi: {
		sample: "Dữ liệu mẫu · Hình ảnh minh họa",
		sync: "Đồng bộ lần cuối",
		unavailable: "Chưa khả dụng",
		pending: "Chờ duyệt trước khi xuất bản",
		priceReview: "Đang xác minh giá",
		syncedPackages: "{count} gói · chờ duyệt giá bán lẻ"
	},
	es: {
		sample: "Datos de ejemplo · Imagen ilustrativa",
		sync: "Última sincronización",
		unavailable: "Aún no disponible",
		pending: "Pendiente de revisión antes de publicar",
		priceReview: "Precio en revisión",
		syncedPackages: "{count} paquetes · pendiente de aprobación del precio"
	},
	pt: {
		sample: "Dados de exemplo · Imagem ilustrativa",
		sync: "Última sincronização",
		unavailable: "Ainda não disponível",
		pending: "Aguardando revisão antes da publicação",
		priceReview: "Preço em análise",
		syncedPackages: "{count} pacotes · aguardando aprovação do preço"
	},
	fr: {
		sample: "Données exemple · Image illustrative",
		sync: "Dernière synchronisation",
		unavailable: "Pas encore disponible",
		pending: "En attente de validation avant publication",
		priceReview: "Prix en cours de vérification",
		syncedPackages: "{count} forfaits · prix de vente en attente d’approbation"
	},
	de: {
		sample: "Beispieldaten · Beispielbild",
		sync: "Zuletzt synchronisiert",
		unavailable: "Noch nicht verfügbar",
		pending: "Prüfung vor Veröffentlichung ausstehend",
		priceReview: "Preis wird geprüft",
		syncedPackages: "{count} Pakete · Freigabe des Verkaufspreises ausstehend"
	},
	ar: {
		sample: "بيانات تجريبية · صورة توضيحية",
		sync: "آخر مزامنة",
		unavailable: "غير متاح بعد",
		pending: "بانتظار المراجعة قبل النشر",
		priceReview: "السعر قيد المراجعة",
		syncedPackages: "{count} باقات · بانتظار اعتماد سعر البيع"
	}
};
function forLocale(locale, key) {
	const parts = locale.trim().replaceAll("_", "-").toLowerCase().split("-").filter(Boolean);
	let language = parts[0] ?? "";
	if (language === "zh") {
		const script = parts.find((part) => part === "hans" || part === "hant");
		const region = parts.find((part) => part.length === 2);
		language = script === "hant" || !script && region && [
			"tw",
			"hk",
			"mo"
		].includes(region) ? "zh-hant" : "zh-hans";
	}
	return (labels$1[language] ?? labels$1.en)[key];
}
function sampleLabel(locale) {
	return forLocale(locale, "sample");
}
function syncLabel(locale) {
	return forLocale(locale, "sync");
}
function unavailableLabel(locale) {
	return forLocale(locale, "unavailable");
}
function priceReviewLabel(locale) {
	return forLocale(locale, "priceReview");
}
function syncedPackagesLabel(locale, count) {
	return forLocale(locale, "syncedPackages").replace("{count}", new Intl.NumberFormat(locale).format(count));
}
// src/services/game-art.ts
var mediaRoot = "/v4/assets/game-media-local/";
var artworkRoles = [
	"cover",
	"logo",
	"banner",
	"currency"
];
var sampleGameIds = Object.freeze({
	"free-fire": 29,
	"genshin-impact": 51,
	"mobile-legends": 31,
	"pubg-mobile": 22,
	rov: 28,
	valorant: 30
});
var localGames = shallowRef(/* @__PURE__ */ new Map());
var requested = false;
var localGameArtCredits = mediaRoot + "credits.html";
function hasLocalGameArt() {
	return localGames.value.size > 0;
}
function canLoadLocalMedia() {
	return typeof window !== "undefined" && [
		"localhost",
		"127.0.0.1",
		"[::1]"
	].includes(window.location.hostname);
}
function isHttps(value) {
	return typeof value === "string" && /^https:\/\/[^\s]+$/.test(value);
}
function parseLocalGames(value) {
	const entries = value?.games;
	const games = /* @__PURE__ */ new Map();
	if (!Array.isArray(entries)) return games;
	for (const game of entries) {
		if (!game || !Number.isSafeInteger(game.id) || game.id <= 0 || typeof game.name !== "string" || !game.name || typeof game.productCode !== "string" || !game.productCode || !game.assets) continue;
		games.set(game.id, game);
	}
	return games;
}
function loadLocalGameArt() {
	if (requested || !canLoadLocalMedia()) return;
	requested = true;
	fetch(mediaRoot + "manifest.json", {
		cache: "no-store",
		credentials: "omit"
	}).then((response) => response.ok && response.headers.get("content-type")?.includes("application/json") ? response.json() : null).then((value) => {
		localGames.value = parseLocalGames(value);
	}).catch(() => {
		requested = false;
	});
}
function localArt(game) {
	if (!game) return {};
	const result = {};
	for (const role of artworkRoles) {
		const asset = game.assets[role];
		if (!asset || asset.localReview !== true || asset.production !== false || !/^[a-z0-9][a-z0-9-]*\.(?:webp|png|jpe?g|avif)$/.test(asset.file) || !/^[a-f0-9]{64}$/.test(asset.sha256) || !isHttps(asset.sourceUrl) || !isHttps(asset.permissionUrl) || !asset.credit?.trim() || !asset.permission?.trim()) continue;
		result[role] = {
			role,
			scope: "localReview",
			gameId: game.id,
			url: mediaRoot + asset.file + "?v=" + asset.sha256.slice(0, 16),
			alt: game.name,
			owner_name: asset.credit,
			background: asset.background === "dark" || asset.background === "light" ? asset.background : void 0
		};
	}
	return result;
}
var titleKey = (value) => value?.normalize("NFKC").trim().toLowerCase();
function resolveGameArt(game) {
	loadLocalGameArt();
	const local = localGames.value.get(game.id);
	const result = local && game.source !== "mock" && titleKey(local.name) === titleKey(game.name) ? localArt(local) : {};
	for (const role of artworkRoles) {
		const approved = game.assets?.filter((item) => item.role === role && item.url);
		const asset = (role === "cover" ? approved?.find((item) => item.url === game.image) : void 0) ?? approved?.at(-1);
		if (asset) result[role] = {
			...asset,
			role,
			scope: "public",
			gameId: game.id
		};
	}
	const isolatedQa = typeof window !== "undefined" && window.location.hostname === "127.0.0.1" && window.location.port === "18015" && document.documentElement.dataset.fixtures === "true";
	if (game.image && (!game.image_preview || isolatedQa) && result.cover?.scope !== "public") result.cover = {
		role: "cover",
		scope: game.image_preview ? "localReview" : "public",
		gameId: game.id,
		url: game.image,
		alt: game.image_alt || game.name || "",
		owner_name: game.image_credit || void 0
	};
	return result;
}
function catalogGameIdForSample(key) {
	return Object.hasOwn(sampleGameIds, key) ? sampleGameIds[key] : void 0;
}
function resolveSampleGameArt(key) {
	loadLocalGameArt();
	const id = catalogGameIdForSample(key);
	return id === void 0 ? {} : localArt(localGames.value.get(id));
}
function featuredGamesWithArt(preferred, catalog, limit = 4, role) {
	const result = [];
	const seen = /* @__PURE__ */ new Set();
	const offers = [...preferred, ...catalog].map((game) => ({
		game,
		art: resolveGameArt(game)
	}));
	const ordered = role === "logo" ? [...offers.filter(({ art }) => art.logo), ...offers] : [
		...offers.filter(({ art }) => art.cover),
		...offers.filter(({ art }) => !art.cover && art.logo),
		...offers
	];
	for (const { game } of ordered) {
		const identity = titleKey(game.name) || game.id;
		if (seen.has(identity)) continue;
		result.push(game);
		seen.add(identity);
		if (result.length === limit) break;
	}
	return result;
}
// src/services/storefront-search.ts
var storefrontSearchPageLimit = 1e4;
function storefrontSearchPage(value) {
	if (typeof value !== "string" || !/^[1-9]\d{0,4}$/.test(value)) return 1;
	const page = Number(value);
	return page <= 1e4 ? page : 1;
}
var editorialKindKey = {
	skin: "common.skins",
	event: "common.events",
	promotion: "common.promotions",
	help: "common.help"
};
function publicDetailRoute(page, reference, slug) {
	const path = `/${page}/${encodeURIComponent(slug || reference)}`;
	return slug ? { path } : {
		path,
		query: { source_ref: "1" }
	};
}
function gameSearchLogo(item, games) {
	if (item.kind !== "game" && item.kind !== "package") return void 0;
	if (item.kind === "package") {
		const reference = item.route.query?.source_ref === "1" ? /^\/games\/(\d+)$/.exec(item.route.path)?.[1] : void 0;
		const game = reference ? games?.find((entry) => entry.id === Number(reference)) : games?.find((entry) => publicDetailRoute("games", entry.id, entry.localized_slug).path === item.route.path);
		if (game) return resolveGameArt(game).logo;
		const separator = item.name.lastIndexOf(" · ");
		if (!reference || separator < 0) return void 0;
		return resolveGameArt({
			id: Number(reference),
			name: item.name.slice(separator + 3)
		}).logo;
	}
	if (!/^[1-9]\d*$/.test(item.ref)) return void 0;
	const id = Number(item.ref);
	return resolveGameArt(games?.find((entry) => entry.id === id) ?? {
		id,
		name: item.name
	}).logo;
}
function buildStorefrontSearchResults(games, services, catalog, articles, translate) {
	return [
		...games.map((x) => ({
			name: x.name,
			search: [
				x.name,
				x.category,
				x.localized_slug,
				x.id
			].join(" "),
			exactTerms: [
				x.name,
				x.localized_slug || "",
				String(x.id)
			],
			kind: translate("common.games"),
			to: publicDetailRoute("games", x.id, x.localized_slug),
			gameRef: String(x.id)
		})),
		...services.map((x) => ({
			name: x.name,
			search: x.service_id + " " + x.name + " " + x.category + " " + x.platform,
			exactTerms: [x.name, x.service_id],
			kind: translate("common.services"),
			to: {
				path: "/services",
				query: {
					q: x.service_id,
					exact_id: "true"
				}
			}
		})),
		...(catalog?.products ?? []).map((x) => ({
			name: x.name,
			search: [
				x.name,
				x.sku,
				x.game,
				x.platform,
				x.localized_slug
			].join(" "),
			exactTerms: [
				x.name,
				x.sku,
				x.localized_slug || ""
			],
			kind: translate("common.shop"),
			to: publicDetailRoute("shop", x.sku, x.localized_slug)
		})),
		...articles.map((x) => ({
			name: x.title,
			search: [
				x.title,
				x.game,
				x.localized_slug,
				x.slug
			].join(" "),
			exactTerms: [
				x.title,
				x.localized_slug || "",
				x.slug
			],
			kind: translate(editorialKindKey[x.category] ?? "common.news"),
			to: publicDetailRoute("news", x.slug, x.localized_slug),
			...x.is_sample === true ? { is_sample: true } : {}
		}))
	];
}
function matchesSocialOfferSearch(offer, term, exactId = false) {
	const query = term.trim();
	if (exactId) return offer.service_id === query;
	return query.toLocaleLowerCase().split(/\s+/).filter(Boolean).every((value) => [
		offer.service_id,
		offer.name,
		offer.platform,
		offer.category,
		offer.description
	].join(" ").toLocaleLowerCase().includes(value));
}
function filterStorefrontSearchResults(results, term, locale) {
	const normalize = (value) => value.normalize("NFKC").toLocaleLowerCase(locale);
	const terms = normalize(term).trim().split(/\s+/).filter(Boolean);
	if (!terms.length) return [];
	const normalizedTerm = terms.join(" ");
	return results.map((item, index) => ({
		item,
		index,
		exact: item.exactTerms.some((value) => normalize(value).trim().split(/\s+/).filter(Boolean).join(" ") === normalizedTerm)
	})).filter(({ item }) => {
		const searchable = normalize(item.search);
		return terms.every((value) => searchable.includes(value));
	}).sort((a, b) => Number(b.exact) - Number(a.exact) || a.index - b.index).slice(0, 20).map(({ item }) => item);
}
// src/stores/recent-shop-views.ts
var MAX_RECENT_SHOP_VIEWS = 6;
var useRecentShopViews = defineStore("recentShopViews", {
	state: () => ({
		customerId: null,
		productIds: []
	}),
	actions: {
		syncIdentity(userId, role) {
			const nextCustomerId = role === "customer" && Number.isSafeInteger(userId) && (userId ?? 0) > 0 ? userId : null;
			if (this.customerId !== nextCustomerId) {
				this.customerId = nextCustomerId;
				this.productIds = [];
			}
		},
		record(productId) {
			if (this.customerId === null || !Number.isSafeInteger(productId) || productId <= 0) return;
			this.productIds = [productId, ...this.productIds.filter((id) => id !== productId)].slice(0, MAX_RECENT_SHOP_VIEWS);
		},
		clear() {
			this.customerId = null;
			this.productIds = [];
		}
	}
});
// src/stores/session.ts
var useSession = defineStore("session", {
	state: () => ({
		account: null,
		checked: false,
		expired: false,
		unreadNotifications: 0
	}),
	actions: {
		syncRecentShopViews() {},
		async refreshUnreadNotifications() {
			const account = this.account;
			if (!account) {
				this.unreadNotifications = 0;
				return;
			}
			const { unread } = await api("market/notifications/unread");
			if (this.account === account) this.unreadNotifications = unread;
		},
		async refresh(identity) {
			const account = this.account;
			const result = await (identity ?? api("me"));
			if (this.account !== account) return;
			this.account = result.user;
			this.checked = true;
			this.syncRecentShopViews();
		},
		async confirmExpiry(account) {
			if (this.account !== account) return;
			if ((await api("me").catch(() => void 0))?.user !== null || this.account !== account) return;
			this.account = null;
			this.expired = true;
			this.unreadNotifications = 0;
			this.syncRecentShopViews();
		},
		async login(email, password) {
			const result = await api("login", { body: {
				email,
				password
			} });
			this.account = result.user;
			this.checked = true;
			this.expired = false;
			this.syncRecentShopViews();
		},
		async register(name, email, password, referral) {
			const result = await api("register", { body: {
				name,
				email,
				password,
				referral
			} });
			this.account = result.user;
			this.checked = true;
			this.expired = false;
			this.syncRecentShopViews();
		},
		async logout() {
			await api("logout", {
				body: {},
				csrf: this.account?.csrf
			});
			this.account = null;
			this.expired = false;
			this.unreadNotifications = 0;
			this.syncRecentShopViews();
		}
	}
});
// src/components/market-navigation.ts
var marketNavigation = [
	{
		href: "/games",
		label: "marketTopup",
		group: "common",
		icon: Gamepad2
	},
	{
		href: "/services",
		label: "marketSocial",
		group: "common",
		icon: Radio
	},
	{
		href: "/game-accounts",
		label: "marketGameAccounts",
		group: "common",
		icon: UsersRound
	},
	{
		href: "/offers/gear",
		label: "marketGear",
		group: "common",
		icon: Headset
	},
	{
		href: "/offers/membership",
		label: "marketMembership",
		group: "common",
		icon: Sparkles
	}
];
var marketSettingByHref = {
	"/games": "games",
	"/services": "social",
	"/game-accounts": "accounts",
	"/offers/gear": "gear",
	"/offers/membership": "membership"
};
function isMarketPathActive(path, href) {
	return path === href || path.startsWith(`${href}/`);
}
// src/services/website.ts
var sectionIds = [
	"hero",
	"markets",
	"featured_games",
	"featured_products",
	"promotions",
	"skins",
	"events",
	"news",
	"contact"
];
var locales = [
	"th",
	"en",
	"ar",
	"de",
	"es",
	"fr",
	"id",
	"ja",
	"ko",
	"ms",
	"pt",
	"vi",
	"zh-hans",
	"zh-hant"
];
var defaultSections = sectionIds.map((id, order) => ({
	id,
	enabled: true,
	order,
	title: "",
	subtitle: ""
}));
var defaultWebsiteSettings = {
	brand: {
		name: "SocialOne",
		logo_url: "",
		favicon_url: ""
	},
	header: {
		games: true,
		social: true,
		accounts: true,
		gear: true,
		membership: true
	},
	markets: {
		games: true,
		social: true,
		accounts: true,
		gear: true,
		membership: true
	},
	home: {
		sections: defaultSections,
		featured_game_ids: [],
		featured_product_ids: []
	},
	hero: {
		title: "",
		subtitle: "",
		image_url: "",
		link: "/games"
	},
	footer: { text: "" },
	contact: {
		email: "",
		phone: "",
		whatsapp_url: "",
		line_url: "",
		facebook_url: "",
		instagram_url: "",
		youtube_url: ""
	},
	announcement: {
		enabled: false,
		text: "",
		starts_at: null,
		ends_at: null
	},
	maintenance: {
		enabled: false,
		message: ""
	},
	appearance: {
		theme: "light",
		default_locale: "th"
	},
	seo: {
		title: "",
		description: "",
		canonical_url: "",
		robots: "noindex"
	}
};
function object(value) {
	return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}
function text(value, fallback, maxLength = 500) {
	return typeof value === "string" ? value.trim().slice(0, maxLength) : fallback;
}
function flag(value, fallback) {
	return typeof value === "boolean" ? value : fallback;
}
function safeIdList(value) {
	if (!Array.isArray(value)) return [];
	return [...new Set(value.filter((item) => typeof item === "string" && /^\d{1,16}$/.test(item)))].slice(0, 50);
}
function safeLink(value, fallback = "") {
	const candidate = text(value, fallback, 2048);
	if (!candidate) return "";
	if (candidate.startsWith("/") && !candidate.startsWith("//") && !candidate.includes("\\")) return candidate;
	try {
		const url = new URL(candidate);
		return url.protocol === "https:" ? url.toString() : fallback;
	} catch {
		return fallback;
	}
}
var imageHosts = /* @__PURE__ */ new Set([
	"24term.in.th",
	"cdn.24term.in.th",
	"cmsassets.rgpub.io",
	"images.blz-contentstack.com",
	"bnetcmsus-a.akamaihd.net"
]);
function safeImage(value) {
	const candidate = text(value, "", 1e3);
	if (!candidate) return "";
	if (/^\/(?:v4|assets|images|api\/v1\/media)\/(?!\.\.)(?!.*%)[A-Za-z0-9_./-]+\.(?:png|webp|jpe?g|avif|ico|svg)$/i.test(candidate)) return candidate;
	try {
		const url = new URL(candidate);
		return url.protocol === "https:" && imageHosts.has(url.hostname) && /\.(?:png|webp|jpe?g|avif|ico|svg)$/i.test(url.pathname) ? url.toString() : "";
	} catch {
		return "";
	}
}
function normalizeWebsiteSettings(value) {
	const raw = object(value);
	const brand = object(raw.brand), header = object(raw.header), markets = object(raw.markets), home = object(raw.home);
	const hero = object(raw.hero), footer = object(raw.footer), contact = object(raw.contact);
	const announcement = object(raw.announcement), maintenance = object(raw.maintenance);
	const appearance = object(raw.appearance), seo = object(raw.seo);
	const defaultSectionsById = new Map(defaultSections.map((section) => [section.id, section]));
	const sections = (Array.isArray(home.sections) ? home.sections : []).flatMap((entry, index) => {
		const item = object(entry);
		if (typeof item.id !== "string" || !sectionIds.includes(item.id)) return [];
		const base = defaultSectionsById.get(item.id);
		return [{
			...base,
			enabled: flag(item.enabled, base.enabled),
			order: Number.isSafeInteger(item.order) ? Math.max(0, Math.min(1e3, Number(item.order))) : index,
			title: text(item.title, "", 160),
			subtitle: text(item.subtitle, "", 500)
		}];
	});
	for (const base of defaultSections) if (!sections.some((section) => section.id === base.id)) sections.push({ ...base });
	sections.sort((left, right) => left.order - right.order);
	const theme = appearance.theme === "dark" ? "dark" : "light";
	const defaultLocale = locales.includes(appearance.default_locale) ? appearance.default_locale : "th";
	return {
		brand: {
			name: text(brand.name, "SocialOne", 80) || "SocialOne",
			logo_url: safeImage(brand.logo_url),
			favicon_url: safeImage(brand.favicon_url)
		},
		header: {
			games: flag(header.games, true),
			social: flag(header.social, true),
			accounts: flag(header.accounts, true),
			gear: flag(header.gear, true),
			membership: flag(header.membership, true)
		},
		markets: {
			games: flag(markets.games, true),
			social: flag(markets.social, true),
			accounts: flag(markets.accounts, true),
			gear: flag(markets.gear, true),
			membership: flag(markets.membership, true)
		},
		home: {
			sections,
			featured_game_ids: safeIdList(home.featured_game_ids),
			featured_product_ids: safeIdList(home.featured_product_ids)
		},
		hero: {
			title: text(hero.title, "", 160),
			subtitle: text(hero.subtitle, "", 500),
			image_url: safeImage(hero.image_url),
			link: safeLink(hero.link, "/games") || "/games"
		},
		footer: { text: text(footer.text, "", 500) },
		contact: {
			email: text(contact.email, "", 254),
			phone: text(contact.phone, "", 40),
			whatsapp_url: safeLink(contact.whatsapp_url),
			line_url: safeLink(contact.line_url),
			facebook_url: safeLink(contact.facebook_url),
			instagram_url: safeLink(contact.instagram_url),
			youtube_url: safeLink(contact.youtube_url)
		},
		announcement: {
			enabled: flag(announcement.enabled, false),
			text: text(announcement.text, "", 500),
			starts_at: typeof announcement.starts_at === "string" ? announcement.starts_at : null,
			ends_at: typeof announcement.ends_at === "string" ? announcement.ends_at : null
		},
		maintenance: {
			enabled: flag(maintenance.enabled, false),
			message: text(maintenance.message, "", 500)
		},
		appearance: {
			theme,
			default_locale: defaultLocale
		},
		seo: {
			title: text(seo.title, "", 160),
			description: text(seo.description, "", 500),
			canonical_url: safeLink(seo.canonical_url),
			robots: seo.robots === "index" ? "index" : "noindex"
		}
	};
}
var websiteSettings = ref(normalizeWebsiteSettings(defaultWebsiteSettings));
var publicLoad;
function loadWebsiteSettings(force = false) {
	if (!force && publicLoad) return publicLoad;
	publicLoad = api("website").then((response) => {
		websiteSettings.value = normalizeWebsiteSettings(response.value);
		return websiteSettings.value;
	}).catch((error) => {
		publicLoad = void 0;
		throw error;
	});
	return publicLoad;
}
// src/components/CompactMarketNavigation.vue?vue&type=script&setup=true&lang.ts
var CompactMarketNavigation_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "CompactMarketNavigation",
	__ssrInlineRender: true,
	props: { ariaLabel: {} },
	emits: ["navigate"],
	setup(__props, { emit: __emit }) {
		const emit = __emit;
		const props = __props;
		const route = useRoute();
		const path = computed(() => stripLocale(route.path).replace(/\/$/, "") || "/");
		const visibleNavigation = computed(() => marketNavigation.filter(({ href }) => websiteSettings.value.markets[marketSettingByHref[href]] && websiteSettings.value.header[marketSettingByHref[href]]));
		function currentLocation(href) {
			if (path.value === href) return "page";
			if (isMarketPathActive(path.value, href)) return "location";
		}
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<nav${ssrRenderAttrs(mergeProps({
				class: "store-nav market-nav-grid",
				"aria-label": props.ariaLabel || _ctx.$t("ui.mainNavigation")
			}, _attrs))}><!--[-->`);
			ssrRenderList(visibleNavigation.value, (item) => {
				_push(ssrRenderComponent(LocaleLink_default, {
					key: item.href,
					class: "market-nav-card",
					to: item.href,
					"aria-current": currentLocation(item.href),
					onClick: ($event) => emit("navigate")
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<span class="market-nav-icon"${_scopeId}>`);
							ssrRenderVNode(_push, createVNode(resolveDynamicComponent(item.icon), { "aria-hidden": "true" }, null), _parent, _scopeId);
							_push(`</span><span class="market-nav-label"${_scopeId}>${ssrInterpolate(_ctx.$t(`${item.group}.${item.label}`))}</span>`);
						} else return [createVNode("span", { class: "market-nav-icon" }, [(openBlock(), createBlock(resolveDynamicComponent(item.icon), { "aria-hidden": "true" }))]), createVNode("span", { class: "market-nav-label" }, toDisplayString$1(_ctx.$t(`${item.group}.${item.label}`)), 1)];
					}),
					_: 2
				}, _parent));
			});
			_push(`<!--]--></nav>`);
		};
	}
});
// src/components/CompactMarketNavigation.vue
var _sfc_setup$26 = CompactMarketNavigation_vue_vue_type_script_setup_true_lang_default.setup;
CompactMarketNavigation_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/CompactMarketNavigation.vue");
	return _sfc_setup$26 ? _sfc_setup$26(props, ctx) : void 0;
};
var CompactMarketNavigation_default = CompactMarketNavigation_vue_vue_type_script_setup_true_lang_default;
// src/components/LanguageSwitcher.vue?vue&type=script&setup=true&lang.ts
var LanguageSwitcher_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "LanguageSwitcher",
	__ssrInlineRender: true,
	setup(__props) {
		const { t, locale } = useI18n();
		useRoute();
		useRouter();
		useSession();
		usePublicData();
		const expanded = ref(false);
		const focusedCode = ref(locale.value);
		const error = ref("");
		const switching = ref(false);
		const current = computed(() => locales$1.find((x) => x.code === locale.value));
		const pickerId = useId();
		ref();
		const control = ref();
		function dismiss(event) {
			if (!(event.target instanceof Node)) return;
			if (!control.value?.contains(event.target)) expanded.value = false;
		}
		onMounted(() => {
			document.addEventListener("pointerdown", dismiss);
			document.addEventListener("focusin", dismiss);
		});
		onUnmounted(() => {
			document.removeEventListener("pointerdown", dismiss);
			document.removeEventListener("focusin", dismiss);
		});
		watch(locale, (code) => {
			focusedCode.value = code;
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<div${ssrRenderAttrs(mergeProps({
				ref_key: "control",
				ref: control,
				class: "language-control"
			}, _attrs))}><button type="button" aria-haspopup="menu"${ssrRenderAttr("aria-expanded", expanded.value)}${ssrRenderAttr("aria-controls", unref(pickerId))}${ssrRenderAttr("aria-label", current.value?.nativeName + " · " + unref(t)("common.chooseLanguage"))}>`);
			_push(ssrRenderComponent(unref(Globe), {
				size: 20,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`<span class="language-name">${ssrInterpolate(current.value?.nativeName)}</span>`);
			_push(ssrRenderComponent(unref(ChevronDown), {
				size: 13,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`</button>`);
			if (expanded.value) {
				_push(`<div${ssrRenderAttr("id", unref(pickerId))} class="language-picker">`);
				if (unref(locales$1).some((item) => item.review === "preview")) _push(`<p class="language-status">${ssrInterpolate(unref(t)("common.translationPending"))}</p>`);
				else _push(`<!---->`);
				_push(`<div class="language-list" role="menu"${ssrRenderAttr("aria-label", unref(t)("common.chooseLanguage"))}><!--[-->`);
				ssrRenderList(unref(locales$1), (item) => {
					_push(`<button type="button" role="menuitemradio"${ssrRenderAttr("data-language-code", item.code)}${ssrRenderAttr("tabindex", item.code === focusedCode.value ? 0 : -1)}${ssrRenderAttr("aria-checked", item.code === unref(locale))}${ssrIncludeBooleanAttr(switching.value) ? " disabled" : ""}><bdi${ssrRenderAttr("lang", item.htmlLang)}${ssrRenderAttr("dir", item.dir)}>${ssrInterpolate(item.nativeName)}</bdi>`);
					if (item.code === unref(locale)) _push(`<span class="language-check" aria-hidden="true">✓</span>`);
					else _push(`<!---->`);
					_push(`</button>`);
				});
				_push(`<!--]--></div></div>`);
			} else _push(`<!---->`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			_push(`</div>`);
		};
	}
});
// src/components/LanguageSwitcher.vue
var _sfc_setup$25 = LanguageSwitcher_vue_vue_type_script_setup_true_lang_default.setup;
LanguageSwitcher_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/LanguageSwitcher.vue");
	return _sfc_setup$25 ? _sfc_setup$25(props, ctx) : void 0;
};
var LanguageSwitcher_default = LanguageSwitcher_vue_vue_type_script_setup_true_lang_default;
// src/components/OfficialGameLogo.vue?vue&type=script&setup=true&lang.ts
var OfficialGameLogo_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "OfficialGameLogo",
	__ssrInlineRender: true,
	props: {
		logo: {},
		name: {},
		eager: { type: Boolean },
		decorative: { type: Boolean }
	},
	emits: ["unavailable"],
	setup(__props, { emit: __emit }) {
		const props = __props;
		const failed = ref(false);
		const mark = computed(() => props.logo?.role === "logo" && props.logo.url ? props.logo : void 0);
		watch(() => mark.value?.url, () => {
			failed.value = false;
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<div${ssrRenderAttrs(mergeProps({
				class: "official-game-logo",
				"data-logo-background": mark.value && !failed.value ? mark.value.background : void 0
			}, _attrs))} data-v-dec05f1e>`);
			if (mark.value && !failed.value) _push(`<img${ssrRenderAttr("src", mark.value.url)}${ssrRenderAttr("alt", __props.decorative ? "" : mark.value.alt || __props.name)} data-game-art-role="logo"${ssrRenderAttr("data-game-art-scope", mark.value.scope)}${ssrRenderAttr("data-game-id", mark.value.gameId)}${ssrRenderAttr("loading", __props.eager ? "eager" : "lazy")} decoding="async" referrerpolicy="no-referrer" data-v-dec05f1e>`);
			else _push(`<span class="official-game-logo__empty"${ssrRenderAttr("data-image-status", failed.value ? "unavailable" : "pending")}${ssrRenderAttr("aria-hidden", __props.decorative ? true : void 0)}${ssrRenderAttr("role", __props.decorative ? void 0 : "img")}${ssrRenderAttr("aria-label", __props.decorative ? void 0 : __props.name + " · " + _ctx.$t(failed.value ? "realContent.imageUnavailable" : "realContent.imagePending"))} data-v-dec05f1e></span>`);
			_push(`</div>`);
		};
	}
});
// src/components/OfficialGameLogo.vue
var _sfc_setup$24 = OfficialGameLogo_vue_vue_type_script_setup_true_lang_default.setup;
OfficialGameLogo_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/OfficialGameLogo.vue");
	return _sfc_setup$24 ? _sfc_setup$24(props, ctx) : void 0;
};
var OfficialGameLogo_default = /*#__PURE__*/ _plugin_vue_export_helper_default(OfficialGameLogo_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-dec05f1e"]]);
// src/components/SharedHeader.vue?vue&type=script&setup=true&lang.ts
var SharedHeader_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "SharedHeader",
	__ssrInlineRender: true,
	emits: ["logout"],
	setup(__props, { emit: __emit }) {
		const serviceLinks = [
			{
				href: "/",
				label: "common.home"
			},
			{
				href: "/games",
				label: "common.games",
				market: "games"
			},
			{
				href: "/services",
				label: "common.services",
				market: "social"
			},
			{
				href: "/game-accounts",
				label: "common.marketGameAccounts",
				market: "accounts"
			},
			{
				href: "/offers/gear",
				label: "common.marketGear",
				market: "gear"
			},
			{
				href: "/offers/membership",
				label: "common.marketMembership",
				market: "membership"
			},
			{
				href: "/promotions",
				label: "common.promotions"
			},
			{
				href: "/news",
				label: "common.news"
			}
		];
		const session = useSession();
		const publicData = usePublicData();
		const route = useRoute();
		useRouter();
		const { t, locale } = useI18n();
		const currentPath = computed(() => stripLocale(route.path).replace(/\/$/, "") || "/");
		const gamesHeader = computed(() => currentPath.value === "/games" || currentPath.value.startsWith("/games/"));
		const compactMarketHeader = computed(() => currentPath.value === "/" || gamesHeader.value || currentPath.value.startsWith("/game-accounts"));
		const authSurface = computed(() => [
			"/login",
			"/register",
			"/recovery"
		].includes(currentPath.value));
		const showStorefrontNavigation = computed(() => !currentPath.value.startsWith("/admin"));
		const visibleServiceLinks = computed(() => serviceLinks.filter((link) => {
			if (!("market" in link)) return true;
			return websiteSettings.value.header[link.market] && websiteSettings.value.markets[link.market];
		}));
		const dark = ref(false);
		let displayMode;
		let systemTheme;
		const searchQuery = ref("");
		const searchSuggestions = ref([]);
		const suggestionsOpen = ref(false);
		const suggestionIndex = ref(-1);
		const suggestionsLoading = ref(false);
		const suggestionsId = `header-search-suggestions-${useId()}`;
		let suggestionRequest = 0;
		const mobileMenu = ref(false);
		const menuButton = ref();
		const accountMenu = ref();
		const accountTrigger = ref();
		ref();
		const navigationPanel = ref();
		const suggestionKindLabel = {
			affiliate_gear: "common.marketGear",
			affiliate_membership: "common.marketMembership",
			game: "common.games",
			social: "common.services",
			product: "common.shop",
			news: "common.news",
			skin: "common.skins",
			event: "common.events",
			promotion: "common.promotions",
			help: "common.help",
			faq: "common.faq",
			package: "ui.package"
		};
		const activeSuggestionId = computed(() => suggestionIndex.value >= 0 ? `${suggestionsId}-option-${suggestionIndex.value}` : void 0);
		function closeSuggestions(invalidatePending = false) {
			if (invalidatePending) {
				suggestionRequest += 1;
				suggestionsLoading.value = false;
			}
			suggestionsOpen.value = false;
			suggestionIndex.value = -1;
		}
		watch([searchQuery, locale], ([value, language], _previous, onCleanup) => {
			const query = value.trim();
			const requestId = ++suggestionRequest;
			searchSuggestions.value = [];
			closeSuggestions();
			suggestionsLoading.value = false;
			if ([...query].length < 2) return;
			const timer = setTimeout(async () => {
				if (requestId !== suggestionRequest) return;
				suggestionsLoading.value = true;
				try {
					const page = await api(`market/search?${new URLSearchParams({
						q: query,
						locale: language,
						page: "1",
						size: "5"
					})}`);
					if (requestId !== suggestionRequest) return;
					searchSuggestions.value = page.items.slice(0, 5);
					suggestionsOpen.value = searchSuggestions.value.length > 0;
				} catch {
					if (requestId === suggestionRequest) closeSuggestions();
				} finally {
					if (requestId === suggestionRequest) suggestionsLoading.value = false;
				}
			}, 180);
			onCleanup(() => {
				clearTimeout(timer);
				if (suggestionRequest === requestId) suggestionRequest += 1;
			});
		}, { flush: "post" });
		function currentServiceLocation(href) {
			const path = currentPath.value;
			if (path === href) return "page";
			if (href !== "/" && isMarketPathActive(path, href)) return "location";
		}
		function dismissHeaderMenus(event) {
			const target = event.target;
			if (!(target instanceof Node)) return;
			if (!navigationPanel.value?.contains(target) && !menuButton.value?.contains(target)) {
				mobileMenu.value = false;
				closeSuggestions(true);
			}
			if (!accountMenu.value?.contains(target)) closeAccountMenu();
		}
		watch(() => route.path, () => {
			mobileMenu.value = false;
			closeSuggestions(true);
			closeAccountMenu();
		});
		function closeMenu() {
			closeSuggestions(true);
			if (!mobileMenu.value) return;
			mobileMenu.value = false;
			menuButton.value?.focus();
		}
		function closeAccountMenu(restoreFocus = false) {
			if (!accountMenu.value?.open) return;
			accountMenu.value.open = false;
			if (restoreFocus) accountTrigger.value?.focus();
		}
		function applyTheme() {
			document.documentElement.dataset.theme = dark.value ? "dark" : "light";
			document.documentElement.classList.toggle("dark", dark.value);
		}
		function syncTheme() {
			dark.value = displayMode === "system" ? !!systemTheme?.matches : (displayMode ?? websiteSettings.value.appearance.theme) === "dark";
			applyTheme();
		}
		function onDisplayTheme(event) {
			const { mode, preview } = event.detail;
			if (preview) return;
			displayMode = mode;
			syncTheme();
		}
		onMounted(() => {
			systemTheme = window.matchMedia?.("(prefers-color-scheme: dark)");
			displayMode = readDisplayTheme(false);
			syncTheme();
			systemTheme?.addEventListener?.("change", syncTheme);
			window.addEventListener("socialone:display-theme", onDisplayTheme);
			loadWebsiteSettings().then(syncTheme).catch(() => void 0);
			document.addEventListener("pointerdown", dismissHeaderMenus);
			document.addEventListener("focusin", dismissHeaderMenus);
		});
		onUnmounted(() => {
			systemTheme?.removeEventListener?.("change", syncTheme);
			window.removeEventListener("socialone:display-theme", onDisplayTheme);
			document.removeEventListener("pointerdown", dismissHeaderMenus);
			document.removeEventListener("focusin", dismissHeaderMenus);
		});
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[--><aside class="fixture-banner" data-v-0417043c>${ssrInterpolate(_ctx.$t("app.001"))}</aside><header class="${ssrRenderClass([{
				"store-sticky": !currentPath.value.startsWith("/admin"),
				"store-header--class-market": currentPath.value === "/game-accounts" || gamesHeader.value,
				"store-header--compact-market": compactMarketHeader.value,
				"store-header--auth": authSurface.value
			}, "store-header"])}" data-v-0417043c><div class="store-heading" data-v-0417043c>`);
			_push(ssrRenderComponent(_component_LocaleLink, {
				class: "wordmark",
				to: "/",
				"aria-label": unref(websiteSettings).brand.name
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						if (unref(websiteSettings).brand.logo_url) _push(`<img${ssrRenderAttr("src", unref(websiteSettings).brand.logo_url)}${ssrRenderAttr("alt", unref(websiteSettings).brand.name)} width="140" height="40" data-v-0417043c${_scopeId}>`);
						else {
							_push(`<!--[-->`);
							_push(ssrRenderComponent(unref(Gamepad2), {
								size: 22,
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
							_push(`<span data-v-0417043c${_scopeId}>${ssrInterpolate(unref(websiteSettings).brand.name)}</span><!--]-->`);
						}
					} else return [unref(websiteSettings).brand.logo_url ? (openBlock(), createBlock("img", {
						key: 0,
						src: unref(websiteSettings).brand.logo_url,
						alt: unref(websiteSettings).brand.name,
						width: "140",
						height: "40"
					}, null, 8, ["src", "alt"])) : (openBlock(), createBlock(Fragment, { key: 1 }, [createVNode(unref(Gamepad2), {
						size: 22,
						"aria-hidden": "true"
					}), createVNode("span", null, toDisplayString$1(unref(websiteSettings).brand.name), 1)], 64))];
				}),
				_: 1
			}, _parent));
			_push(`<div class="account-links" data-v-0417043c>`);
			_push(ssrRenderComponent(LanguageSwitcher_default, null, null, _parent));
			if (!unref(session).account || unref(session).account.role === "customer") _push(ssrRenderComponent(_component_LocaleLink, {
				class: "header-icon-link",
				to: "/cart",
				"aria-label": _ctx.$t("customer.cart")
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(ssrRenderComponent(unref(ShoppingCart), {
						size: 20,
						"aria-hidden": "true"
					}, null, _parent, _scopeId));
					else return [createVNode(unref(ShoppingCart), {
						size: 20,
						"aria-hidden": "true"
					})];
				}),
				_: 1
			}, _parent));
			else _push(`<!---->`);
			if (unref(session).account?.role === "customer") _push(ssrRenderComponent(_component_LocaleLink, {
				class: "header-wallet",
				to: "/wallet",
				"aria-label": _ctx.$t("common.testWallet") + " · " + unref(money)(unref(session).account.balance)
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(ssrRenderComponent(unref(Wallet), {
							size: 20,
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
						_push(`<span data-v-0417043c${_scopeId}>${ssrInterpolate(unref(money)(unref(session).account.balance))}</span>`);
					} else return [createVNode(unref(Wallet), {
						size: 20,
						"aria-hidden": "true"
					}), createVNode("span", null, toDisplayString$1(unref(money)(unref(session).account.balance)), 1)];
				}),
				_: 1
			}, _parent));
			else _push(`<!---->`);
			_push(ssrRenderComponent(_component_LocaleLink, {
				class: "header-icon-link",
				to: "/notifications",
				"aria-label": _ctx.$t("notifications.bell", { count: unref(session).unreadNotifications })
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(ssrRenderComponent(unref(Bell), {
							size: 20,
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
						if (unref(session).unreadNotifications) _push(`<span class="notification-count" aria-hidden="true" data-v-0417043c${_scopeId}>${ssrInterpolate(unref(session).unreadNotifications > 99 ? "99+" : unref(session).unreadNotifications)}</span>`);
						else _push(`<!---->`);
					} else return [createVNode(unref(Bell), {
						size: 20,
						"aria-hidden": "true"
					}), unref(session).unreadNotifications ? (openBlock(), createBlock("span", {
						key: 0,
						class: "notification-count",
						"aria-hidden": "true"
					}, toDisplayString$1(unref(session).unreadNotifications > 99 ? "99+" : unref(session).unreadNotifications), 1)) : createCommentVNode("", true)];
				}),
				_: 1
			}, _parent));
			_push(`<button class="icon-button" type="button"${ssrRenderAttr("aria-label", dark.value ? _ctx.$t("ui.lightMode") : _ctx.$t("ui.darkMode"))} data-v-0417043c>`);
			if (dark.value) _push(ssrRenderComponent(unref(Sun), {
				size: 20,
				"aria-hidden": "true"
			}, null, _parent));
			else _push(ssrRenderComponent(unref(Moon), {
				size: 20,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`</button>`);
			if (!unref(session).account) _push(ssrRenderComponent(_component_LocaleLink, {
				class: "header-login",
				to: "/login",
				"aria-label": unref(t)("common.login")
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(ssrRenderComponent(unref(LogIn), {
							size: 20,
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
						_push(`<span data-v-0417043c${_scopeId}>${ssrInterpolate(unref(t)("common.login"))}</span>`);
					} else return [createVNode(unref(LogIn), {
						size: 20,
						"aria-hidden": "true"
					}), createVNode("span", null, toDisplayString$1(unref(t)("common.login")), 1)];
				}),
				_: 1
			}, _parent));
			else {
				_push(`<details class="header-account" data-v-0417043c><summary data-v-0417043c>`);
				_push(ssrRenderComponent(unref(UserRound), {
					size: 20,
					"aria-hidden": "true"
				}, null, _parent));
				_push(ssrRenderComponent(unref(ChevronDown), {
					size: 13,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<span class="sr-only" data-v-0417043c>${ssrInterpolate(_ctx.$t("ui.accountNavigation"))}</span></summary><nav class="account-nav"${ssrRenderAttr("aria-label", _ctx.$t("ui.accountNavigation"))} data-v-0417043c><span data-v-0417043c>${ssrInterpolate(unref(session).account.name)}</span>`);
				if (unref(session).account.role === "customer") {
					_push(`<!--[-->`);
					_push(ssrRenderComponent(_component_LocaleLink, {
						class: "compact-wallet",
						to: "/wallet"
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("common.testWallet"))} · ${ssrInterpolate(unref(money)(unref(session).account.balance))}`);
							else return [createTextVNode(toDisplayString$1(_ctx.$t("common.testWallet")) + " · " + toDisplayString$1(unref(money)(unref(session).account.balance)), 1)];
						}),
						_: 1
					}, _parent));
					_push(ssrRenderComponent(_component_LocaleLink, { to: "/account" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(unref(myAccountCopy)(unref(locale)).title)}`);
							else return [createTextVNode(toDisplayString$1(unref(myAccountCopy)(unref(locale)).title), 1)];
						}),
						_: 1
					}, _parent));
					_push(ssrRenderComponent(_component_LocaleLink, { to: "/history" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("ui.orderHistory"))}`);
							else return [createTextVNode(toDisplayString$1(_ctx.$t("ui.orderHistory")), 1)];
						}),
						_: 1
					}, _parent));
					_push(ssrRenderComponent(_component_LocaleLink, { to: "/purchases" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("ui.myPurchases"))}`);
							else return [createTextVNode(toDisplayString$1(_ctx.$t("ui.myPurchases")), 1)];
						}),
						_: 1
					}, _parent));
					_push(ssrRenderComponent(_component_LocaleLink, { to: "/orders" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("ui.socialHistory"))}`);
							else return [createTextVNode(toDisplayString$1(_ctx.$t("ui.socialHistory")), 1)];
						}),
						_: 1
					}, _parent));
					_push(ssrRenderComponent(_component_LocaleLink, { to: "/game-history" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("ui.topupHistory"))}`);
							else return [createTextVNode(toDisplayString$1(_ctx.$t("ui.topupHistory")), 1)];
						}),
						_: 1
					}, _parent));
					_push(ssrRenderComponent(_component_LocaleLink, { to: "/support" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("app.004"))}`);
							else return [createTextVNode(toDisplayString$1(_ctx.$t("app.004")), 1)];
						}),
						_: 1
					}, _parent));
					_push(`<!--]-->`);
				} else {
					_push(`<!--[-->`);
					_push(ssrRenderComponent(_component_LocaleLink, { to: "/admin" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("ui.admin"))}`);
							else return [createTextVNode(toDisplayString$1(_ctx.$t("ui.admin")), 1)];
						}),
						_: 1
					}, _parent));
					_push(ssrRenderComponent(_component_LocaleLink, { to: "/admin-market" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("ui.manageStore"))}`);
							else return [createTextVNode(toDisplayString$1(_ctx.$t("ui.manageStore")), 1)];
						}),
						_: 1
					}, _parent));
					if (unref(session).account.permissions.includes("catalog") || unref(session).account.permissions.includes("publish")) _push(ssrRenderComponent(_component_LocaleLink, { to: "/admin/affiliate" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("affiliateAdmin.title"))}`);
							else return [createTextVNode(toDisplayString$1(_ctx.$t("affiliateAdmin.title")), 1)];
						}),
						_: 1
					}, _parent));
					else _push(`<!---->`);
					_push(`<!--]-->`);
				}
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/events" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("common.events"))}`);
						else return [createTextVNode(toDisplayString$1(_ctx.$t("common.events")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`<button type="button" data-v-0417043c>${ssrInterpolate(_ctx.$t("common.logout"))}</button></nav></details>`);
			}
			_push(`<button class="mobile-menu-toggle" type="button"${ssrRenderAttr("aria-expanded", mobileMenu.value)}${ssrRenderAttr("aria-label", unref(t)("common.search") + " · " + unref(t)("common.menu"))} aria-controls="site-navigation" data-v-0417043c>`);
			if (mobileMenu.value) _push(ssrRenderComponent(unref(X), {
				size: 20,
				"aria-hidden": "true"
			}, null, _parent));
			else _push(ssrRenderComponent(unref(Search), {
				size: 20,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`</button></div></div><div id="site-navigation" class="${ssrRenderClass({
				"mobile-open": mobileMenu.value,
				"internal-navigation": currentPath.value !== "/"
			})}" data-v-0417043c><form class="header-search" role="search" data-v-0417043c><label class="sr-only" for="header-search-input" data-v-0417043c>${ssrInterpolate(_ctx.$t("app.002"))}</label><input id="header-search-input"${ssrRenderAttr("value", searchQuery.value)} type="search"${ssrRenderAttr("maxlength", unref(120))}${ssrRenderAttr("placeholder", _ctx.$t("app.003"))} role="combobox" aria-autocomplete="list"${ssrRenderAttr("aria-expanded", suggestionsOpen.value)}${ssrRenderAttr("aria-controls", suggestionsId)}${ssrRenderAttr("aria-activedescendant", activeSuggestionId.value)}${ssrRenderAttr("aria-busy", suggestionsLoading.value)} data-v-0417043c><button type="submit"${ssrRenderAttr("aria-label", _ctx.$t("common.search"))} data-v-0417043c>`);
			_push(ssrRenderComponent(unref(Search), {
				size: 20,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`</button><ul${ssrRenderAttr("id", suggestionsId)} class="header-search-suggestions" role="listbox"${ssrRenderAttr("aria-label", _ctx.$t("ui.searchResults"))}${ssrRenderDynamicAttr("hidden", !suggestionsOpen.value || !searchSuggestions.value.length)} data-v-0417043c><!--[-->`);
			ssrRenderList(searchSuggestions.value, (item, index) => {
				_push(`<li${ssrRenderAttr("id", `${suggestionsId}-option-${index}`)} role="option"${ssrRenderAttr("aria-selected", index === suggestionIndex.value)} data-v-0417043c><span class="header-suggestion-name" data-v-0417043c>`);
				if (item.kind === "game" || item.kind === "package") _push(ssrRenderComponent(OfficialGameLogo_default, {
					class: "header-suggestion-logo",
					logo: unref(gameSearchLogo)(item, unref(publicData)?.catalog.games),
					name: item.name,
					decorative: ""
				}, null, _parent));
				else _push(`<!---->`);
				_push(`<span data-v-0417043c>${ssrInterpolate(item.name)} <small data-v-0417043c>${ssrInterpolate(unref(t)(suggestionKindLabel[item.kind]))}</small></span></span>`);
				if (item.is_sample) _push(`<small data-v-0417043c>${ssrInterpolate(unref(sampleLabel)(unref(locale)))}</small>`);
				else _push(`<!---->`);
				_push(`</li>`);
			});
			_push(`<!--]--></ul></form>`);
			if (currentPath.value !== "/") _push(ssrRenderComponent(CompactMarketNavigation_default, { onNavigate: closeMenu }, null, _parent));
			else _push(`<!---->`);
			_push(`</div>`);
			if (showStorefrontNavigation.value) {
				_push(`<nav class="header-service-nav"${ssrRenderAttr("aria-label", unref(t)("common.menu"))} data-v-0417043c><!--[-->`);
				ssrRenderList(visibleServiceLinks.value, (link) => {
					_push(ssrRenderComponent(_component_LocaleLink, {
						key: link.href,
						to: link.href,
						"aria-current": currentServiceLocation(link.href)
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(unref(t)(link.label))}`);
							else return [createTextVNode(toDisplayString$1(unref(t)(link.label)), 1)];
						}),
						_: 2
					}, _parent));
				});
				_push(`<!--]--></nav>`);
			} else _push(`<!---->`);
			_push(`</header>`);
			if (showStorefrontNavigation.value && !authSurface.value) _push(ssrRenderComponent(CompactMarketNavigation_default, {
				class: "mobile-market-dock",
				"aria-label": _ctx.$t("ui.mainNavigation")
			}, null, _parent));
			else _push(`<!---->`);
			_push(`<!--]-->`);
		};
	}
});
// src/components/SharedHeader.vue
var _sfc_setup$23 = SharedHeader_vue_vue_type_script_setup_true_lang_default.setup;
SharedHeader_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/SharedHeader.vue");
	return _sfc_setup$23 ? _sfc_setup$23(props, ctx) : void 0;
};
var SharedHeader_default = /*#__PURE__*/ _plugin_vue_export_helper_default(SharedHeader_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-0417043c"]]);
// src/brand-icon.svg
var brand_icon_default = "data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3e%3crect%20width='64'%20height='64'%20rx='14'%20fill='%231d4ed8'/%3e%3cpath%20d='M46%2017H27a10%2010%200%200%200%200%2020h10a4%204%200%200%201%200%208H17v9h20a13%2013%200%200%200%200-26H27a1%201%200%200%201%200-2h19z'%20fill='%23fff'/%3e%3c/svg%3e";
// src/components/PwaInstallPrompt.vue?vue&type=script&setup=true&lang.ts
var PwaInstallPrompt_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "PwaInstallPrompt",
	__ssrInlineRender: true,
	setup(__props) {
		const copy = {
			th: {
				install: "ติดตั้ง SocialOne",
				safari: "ใน Safari ให้แตะ “แชร์” แล้วเลือก “เพิ่มไปยังหน้าจอโฮม”",
				openAsApp: "หากพบตัวเลือก “เปิดเป็นเว็บแอป” ให้เปิดใช้งาน แล้วแตะ “เพิ่ม”",
				unavailable: "เปิดหน้าต่างติดตั้งไม่ได้ ลองติดตั้งจากเมนูเบราว์เซอร์"
			},
			en: {
				install: "Install SocialOne",
				safari: "In Safari, tap Share, then Add to Home Screen.",
				openAsApp: "Turn on Open as Web App if available, then tap Add.",
				unavailable: "The install prompt could not open. Try installing from your browser menu."
			},
			"zh-hans": {
				install: "安装 SocialOne",
				safari: "在 Safari 中轻点“共享”，然后选择“添加到主屏幕”。",
				openAsApp: "如果显示“作为网页 App 打开”，请开启它，然后轻点“添加”。",
				unavailable: "无法打开安装提示。请尝试从浏览器菜单安装。"
			},
			"zh-hant": {
				install: "安裝 SocialOne",
				safari: "在 Safari 中點一下「分享」，然後選擇「加入主畫面」。",
				openAsApp: "如有「以網頁 App 開啟」選項，請將它開啟，再點一下「加入」。",
				unavailable: "無法開啟安裝提示。請嘗試從瀏覽器選單安裝。"
			},
			ja: {
				install: "SocialOne をインストール",
				safari: "Safari で「共有」をタップし、「ホーム画面に追加」を選択します。",
				openAsApp: "「Webアプリとして開く」が表示されたらオンにし、「追加」をタップします。",
				unavailable: "インストール画面を開けませんでした。ブラウザーのメニューからお試しください。"
			},
			ko: {
				install: "SocialOne 설치",
				safari: "Safari에서 공유를 탭한 뒤 홈 화면에 추가를 선택하세요.",
				openAsApp: "웹 앱으로 열기 옵션이 있으면 켠 다음 추가를 탭하세요.",
				unavailable: "설치 창을 열 수 없습니다. 브라우저 메뉴에서 설치해 보세요."
			},
			id: {
				install: "Instal SocialOne",
				safari: "Di Safari, ketuk Bagikan, lalu Tambahkan ke Layar Utama.",
				openAsApp: "Aktifkan Buka sebagai App Web jika tersedia, lalu ketuk Tambah.",
				unavailable: "Dialog instalasi tidak dapat dibuka. Coba instal dari menu browser."
			},
			ms: {
				install: "Pasang SocialOne",
				safari: "Dalam Safari, ketik Kongsi, kemudian Tambah ke Skrin Utama.",
				openAsApp: "Hidupkan Buka sebagai App Web jika tersedia, kemudian ketik Tambah.",
				unavailable: "Dialog pemasangan tidak dapat dibuka. Cuba pasang melalui menu pelayar."
			},
			vi: {
				install: "Cài đặt SocialOne",
				safari: "Trong Safari, chạm vào Chia sẻ, rồi chọn Thêm vào MH chính.",
				openAsApp: "Bật Mở dưới dạng ứng dụng web nếu có, rồi chạm vào Thêm.",
				unavailable: "Không mở được hộp thoại cài đặt. Hãy thử cài đặt từ menu trình duyệt."
			},
			es: {
				install: "Instalar SocialOne",
				safari: "En Safari, toca Compartir y elige Añadir a pantalla de inicio.",
				openAsApp: "Activa Abrir como app web si aparece y toca Añadir.",
				unavailable: "No se pudo abrir el aviso de instalación. Prueba desde el menú del navegador."
			},
			pt: {
				install: "Instalar SocialOne",
				safari: "No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início.",
				openAsApp: "Ative Abrir como App da Web, se disponível, e toque em Adicionar.",
				unavailable: "Não foi possível abrir a janela de instalação. Tente instalar pelo menu do navegador."
			},
			fr: {
				install: "Installer SocialOne",
				safari: "Dans Safari, touchez Partager, puis Sur l’écran d’accueil.",
				openAsApp: "Activez Ouvrir comme app web si l’option apparaît, puis touchez Ajouter.",
				unavailable: "La fenêtre d’installation ne s’est pas ouverte. Essayez depuis le menu de votre navigateur."
			},
			de: {
				install: "SocialOne installieren",
				safari: "Tippe in Safari auf „Teilen“ und dann auf „Zum Home-Bildschirm“.",
				openAsApp: "Aktiviere „Als Web-App öffnen“, falls verfügbar, und tippe auf „Hinzufügen“.",
				unavailable: "Das Installationsfenster konnte nicht geöffnet werden. Versuche es über das Browsermenü."
			},
			ar: {
				install: "تثبيت SocialOne",
				safari: "في Safari، اضغط على «مشاركة»، ثم اختر «إضافة إلى الشاشة الرئيسية».",
				openAsApp: "فعّل «فتح كتطبيق ويب» إذا ظهر الخيار، ثم اضغط على «إضافة».",
				unavailable: "تعذر فتح نافذة التثبيت. جرّب التثبيت من قائمة المتصفح."
			}
		};
		const { locale, t } = useI18n({ useScope: "global" });
		const labels = computed(() => copy[locale.value] ?? copy.th);
		const promptEvent = shallowRef();
		const installed = ref(false);
		const standalone = ref(false);
		const online = ref(true);
		const iosSafari = ref(false);
		const dismissed = ref(false);
		const expanded = ref(false);
		const prompting = ref(false);
		const failed = ref(false);
		const instructionsId = useId();
		let displayMode;
		const showPrompt = computed(() => online.value && !dismissed.value && !installed.value && !standalone.value && (promptEvent.value !== void 0 || iosSafari.value || failed.value));
		function onInstallAvailable(event) {
			const candidate = event;
			if (typeof candidate.prompt !== "function" || dismissed.value || installed.value || standalone.value) return;
			candidate.preventDefault();
			failed.value = false;
			promptEvent.value = candidate;
		}
		function onInstalled() {
			installed.value = true;
			promptEvent.value = void 0;
		}
		function syncDisplayMode() {
			const device = navigator;
			standalone.value = displayMode?.matches === true || device.standalone === true;
		}
		function syncConnection() {
			online.value = navigator.onLine;
		}
		onMounted(() => {
			displayMode = window.matchMedia?.("(display-mode: standalone)");
			displayMode?.addEventListener?.("change", syncDisplayMode);
			syncDisplayMode();
			syncConnection();
			const { userAgent, maxTouchPoints } = navigator;
			const ios = /iPhone|iPad|iPod/.test(userAgent) || /Macintosh/.test(userAgent) && maxTouchPoints > 1;
			iosSafari.value = window.isSecureContext && ios && /Version\/\S+.*Safari\//.test(userAgent);
			window.addEventListener("beforeinstallprompt", onInstallAvailable);
			window.addEventListener("appinstalled", onInstalled);
			window.addEventListener("offline", syncConnection);
			window.addEventListener("online", syncConnection);
		});
		onUnmounted(() => {
			displayMode?.removeEventListener?.("change", syncDisplayMode);
			window.removeEventListener("beforeinstallprompt", onInstallAvailable);
			window.removeEventListener("appinstalled", onInstalled);
			window.removeEventListener("offline", syncConnection);
			window.removeEventListener("online", syncConnection);
		});
		return (_ctx, _push, _parent, _attrs) => {
			if (showPrompt.value) {
				_push(`<div${ssrRenderAttrs(mergeProps({ class: "pwa-install-prompt" }, _attrs))} data-v-f5dd06b3><img${ssrRenderAttr("src", unref(brand_icon_default))} width="36" height="36" alt="" class="pwa-install-icon" data-v-f5dd06b3><div class="pwa-install-content" data-v-f5dd06b3>`);
				if (!failed.value || iosSafari.value) _push(`<button type="button" class="pwa-install-action"${ssrIncludeBooleanAttr(prompting.value) ? " disabled" : ""}${ssrRenderAttr("aria-expanded", iosSafari.value && !promptEvent.value ? expanded.value : void 0)}${ssrRenderAttr("aria-controls", iosSafari.value && !promptEvent.value ? unref(instructionsId) : void 0)} data-v-f5dd06b3>${ssrInterpolate(labels.value.install)}</button>`);
				else _push(`<!---->`);
				if (iosSafari.value && !promptEvent.value) _push(`<div${ssrRenderAttr("id", unref(instructionsId))} class="pwa-install-details" style="${ssrRenderStyle(expanded.value ? null : { display: "none" })}" data-v-f5dd06b3><p data-v-f5dd06b3>${ssrInterpolate(labels.value.safari)}</p><p data-v-f5dd06b3>${ssrInterpolate(labels.value.openAsApp)}</p></div>`);
				else _push(`<!---->`);
				if (failed.value) _push(`<p role="status" class="pwa-install-details" data-v-f5dd06b3>${ssrInterpolate(labels.value.unavailable)}</p>`);
				else _push(`<!---->`);
				_push(`</div><button type="button" class="pwa-install-dismiss"${ssrRenderAttr("aria-label", unref(t)("common.close"))} data-v-f5dd06b3>`);
				_push(ssrRenderComponent(unref(X), {
					size: 18,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`</button></div>`);
			} else _push(`<!---->`);
		};
	}
});
// src/components/PwaInstallPrompt.vue
var _sfc_setup$22 = PwaInstallPrompt_vue_vue_type_script_setup_true_lang_default.setup;
PwaInstallPrompt_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/PwaInstallPrompt.vue");
	return _sfc_setup$22 ? _sfc_setup$22(props, ctx) : void 0;
};
var PwaInstallPrompt_default = /*#__PURE__*/ _plugin_vue_export_helper_default(PwaInstallPrompt_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-f5dd06b3"]]);
// src/components/PwaNetworkStatus.vue?vue&type=script&setup=true&lang.ts
var PwaNetworkStatus_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "PwaNetworkStatus",
	__ssrInlineRender: true,
	setup(__props) {
		const copy = {
			th: {
				offline: "คุณออฟไลน์อยู่ เชื่อมต่ออีกครั้งเพื่อใช้งานต่อ",
				restored: "เชื่อมต่อเครือข่ายอีกครั้งแล้ว"
			},
			en: {
				offline: "You’re offline. Reconnect to continue.",
				restored: "Network connection restored."
			},
			"zh-hans": {
				offline: "当前处于离线状态，请重新连接网络后继续。",
				restored: "网络连接已恢复。"
			},
			"zh-hant": {
				offline: "目前處於離線狀態，請重新連線後繼續。",
				restored: "網路連線已恢復。"
			},
			ja: {
				offline: "オフラインです。ネットワークに再接続してください。",
				restored: "ネットワーク接続が復旧しました。"
			},
			ko: {
				offline: "오프라인 상태입니다. 계속하려면 다시 연결하세요.",
				restored: "네트워크 연결이 복구되었습니다."
			},
			id: {
				offline: "Anda sedang offline. Sambungkan kembali untuk melanjutkan.",
				restored: "Koneksi jaringan pulih."
			},
			ms: {
				offline: "Anda di luar talian. Sambung semula untuk meneruskan.",
				restored: "Sambungan rangkaian dipulihkan."
			},
			vi: {
				offline: "Bạn đang ngoại tuyến. Hãy kết nối lại để tiếp tục.",
				restored: "Đã khôi phục kết nối mạng."
			},
			es: {
				offline: "No tienes conexión. Vuelve a conectarte para continuar.",
				restored: "Se ha restablecido la conexión de red."
			},
			pt: {
				offline: "Você está offline. Reconecte-se para continuar.",
				restored: "Conexão de rede restabelecida."
			},
			fr: {
				offline: "Vous êtes hors ligne. Reconnectez-vous pour continuer.",
				restored: "Connexion réseau rétablie."
			},
			de: {
				offline: "Du bist offline. Stelle die Verbindung wieder her, um fortzufahren.",
				restored: "Netzwerkverbindung wiederhergestellt."
			},
			ar: {
				offline: "أنت غير متصل بالإنترنت. أعد الاتصال للمتابعة.",
				restored: "تمت استعادة الاتصال بالشبكة."
			}
		};
		const { locale } = useI18n({ useScope: "global" });
		const state = ref();
		const label = computed(() => state.value && (copy[locale.value] ?? copy.th)[state.value]);
		let resetTimer;
		function showOffline() {
			window.clearTimeout(resetTimer);
			state.value = "offline";
		}
		function showRestored() {
			if (state.value !== "offline") return;
			state.value = "restored";
			resetTimer = window.setTimeout(() => {
				state.value = void 0;
			}, 5e3);
		}
		onMounted(() => {
			if (!navigator.onLine) showOffline();
			window.addEventListener("offline", showOffline);
			window.addEventListener("online", showRestored);
		});
		onUnmounted(() => {
			window.removeEventListener("offline", showOffline);
			window.removeEventListener("online", showRestored);
			window.clearTimeout(resetTimer);
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<div${ssrRenderAttrs(mergeProps({
				role: "status",
				"aria-atomic": "true"
			}, _attrs))} data-v-4f211c99>`);
			if (state.value) {
				_push(`<p class="pwa-network-status"${ssrRenderAttr("data-state", state.value)} data-v-4f211c99>`);
				if (state.value === "offline") _push(ssrRenderComponent(unref(WifiOff), {
					size: 18,
					"aria-hidden": "true"
				}, null, _parent));
				else _push(ssrRenderComponent(unref(Wifi), {
					size: 18,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<span data-v-4f211c99>${ssrInterpolate(label.value)}</span></p>`);
			} else _push(`<!---->`);
			_push(`</div>`);
		};
	}
});
// src/components/PwaNetworkStatus.vue
var _sfc_setup$21 = PwaNetworkStatus_vue_vue_type_script_setup_true_lang_default.setup;
PwaNetworkStatus_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/PwaNetworkStatus.vue");
	return _sfc_setup$21 ? _sfc_setup$21(props, ctx) : void 0;
};
var PwaNetworkStatus_default = /*#__PURE__*/ _plugin_vue_export_helper_default(PwaNetworkStatus_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-4f211c99"]]);
// src/components/PwaUpdateNotice.vue?vue&type=script&setup=true&lang.ts
var PwaUpdateNotice_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "PwaUpdateNotice",
	__ssrInlineRender: true,
	setup(__props) {
		const { t } = useI18n({
			useScope: "local",
			messages: {
				th: {
					available: "มีอัปเดตใหม่",
					save: "ทำรายการให้เสร็จหรือบันทึกงานก่อนโหลดหน้าใหม่",
					busy: "รอให้คำขอปัจจุบันเสร็จสิ้น แล้วลองอัปเดตอีกครั้ง",
					later: "ไว้ภายหลัง",
					refresh: "อัปเดตและโหลดหน้าใหม่"
				},
				en: {
					available: "An update is available",
					save: "Save your work before reloading.",
					busy: "Wait for the current request to finish, then try again.",
					later: "Later",
					refresh: "Update and reload"
				},
				"zh-hans": {
					available: "有可用更新",
					save: "请在重新加载前保存当前进度。",
					busy: "请等待当前请求完成后重试。",
					later: "稍后",
					refresh: "更新并重新加载"
				},
				"zh-hant": {
					available: "有可用更新",
					save: "請在重新載入前儲存目前的進度。",
					busy: "請等待目前的要求完成後再試一次。",
					later: "稍後",
					refresh: "更新並重新載入"
				},
				ja: {
					available: "アップデートがあります",
					save: "再読み込みする前に作業内容を保存してください。",
					busy: "現在のリクエストが完了してから、もう一度お試しください。",
					later: "後で",
					refresh: "更新して再読み込み"
				},
				ko: {
					available: "업데이트를 사용할 수 있습니다",
					save: "페이지를 다시 불러오기 전에 작업을 저장하세요.",
					busy: "현재 요청이 완료되면 다시 시도하세요.",
					later: "나중에",
					refresh: "업데이트하고 새로고침"
				},
				id: {
					available: "Pembaruan tersedia",
					save: "Simpan pekerjaan Anda sebelum memuat ulang.",
					busy: "Tunggu hingga permintaan saat ini selesai, lalu coba lagi.",
					later: "Nanti",
					refresh: "Perbarui dan muat ulang"
				},
				ms: {
					available: "Kemas kini tersedia",
					save: "Simpan kerja anda sebelum memuat semula.",
					busy: "Tunggu sehingga permintaan semasa selesai, kemudian cuba lagi.",
					later: "Kemudian",
					refresh: "Kemas kini dan muat semula"
				},
				vi: {
					available: "Có bản cập nhật",
					save: "Hãy lưu công việc trước khi tải lại trang.",
					busy: "Hãy đợi yêu cầu hiện tại hoàn tất, sau đó thử lại.",
					later: "Để sau",
					refresh: "Cập nhật và tải lại"
				},
				es: {
					available: "Hay una actualización disponible",
					save: "Guarda tu trabajo antes de recargar la página.",
					busy: "Espera a que termine la solicitud en curso y vuelve a intentarlo.",
					later: "Más tarde",
					refresh: "Actualizar y recargar"
				},
				pt: {
					available: "Há uma atualização disponível",
					save: "Salve seu trabalho antes de recarregar a página.",
					busy: "Aguarde a conclusão da solicitação atual e tente novamente.",
					later: "Mais tarde",
					refresh: "Atualizar e recarregar"
				},
				fr: {
					available: "Une mise à jour est disponible",
					save: "Enregistrez votre travail avant de recharger la page.",
					busy: "Attendez la fin de la requête en cours, puis réessayez.",
					later: "Plus tard",
					refresh: "Mettre à jour et recharger"
				},
				de: {
					available: "Ein Update ist verfügbar",
					save: "Speichere deine Arbeit, bevor du die Seite neu lädst.",
					busy: "Warte, bis die laufende Anfrage abgeschlossen ist, und versuche es dann erneut.",
					later: "Später",
					refresh: "Aktualisieren und neu laden"
				},
				ar: {
					available: "يتوفر تحديث",
					save: "احفظ عملك قبل إعادة تحميل الصفحة.",
					busy: "انتظر حتى ينتهي الطلب الحالي، ثم حاول مرة أخرى.",
					later: "لاحقًا",
					refresh: "التحديث وإعادة التحميل"
				}
			}
		});
		const waitingWorker = shallowRef();
		const deferred = ref(false);
		const apiBusy = ref(false);
		const visible = computed(() => !!waitingWorker.value && !deferred.value);
		function clearWorker() {
			waitingWorker.value?.removeEventListener("statechange", handleWorkerState);
			waitingWorker.value = void 0;
		}
		function handleWorkerState() {
			if (waitingWorker.value?.state !== "installed") clearWorker();
		}
		function offerUpdate(event) {
			const worker = event.detail?.worker;
			if (worker?.state !== "installed" || worker === waitingWorker.value) return;
			clearWorker();
			waitingWorker.value = worker;
			deferred.value = false;
			worker.addEventListener("statechange", handleWorkerState);
		}
		function updateApiBusy(event) {
			const pending = event.detail?.pending;
			if (typeof pending === "number") apiBusy.value = pending > 0;
		}
		onMounted(() => {
			apiBusy.value = document.documentElement.dataset.socialOneApiBusy === "true";
			window.addEventListener("socialone:api-activity", updateApiBusy);
			window.addEventListener("socialone:pwa-update", offerUpdate);
		});
		onUnmounted(() => {
			window.removeEventListener("socialone:api-activity", updateApiBusy);
			window.removeEventListener("socialone:pwa-update", offerUpdate);
			clearWorker();
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<div${ssrRenderAttrs(mergeProps({ class: ["pwa-update-notice", { "pwa-update-notice-visible": visible.value }] }, _attrs))} data-v-a6e6e346><div class="pwa-update-copy" role="status" aria-live="polite" aria-atomic="true" data-v-a6e6e346>`);
			if (visible.value) _push(`<!--[--><strong data-v-a6e6e346>${ssrInterpolate(unref(t)("available"))}</strong><p data-v-a6e6e346>${ssrInterpolate(unref(t)(apiBusy.value ? "busy" : "save"))}</p><!--]-->`);
			else _push(`<!---->`);
			_push(`</div>`);
			if (visible.value) _push(`<div class="pwa-update-actions" data-v-a6e6e346><button type="button" data-test="pwa-update-later" data-v-a6e6e346>${ssrInterpolate(unref(t)("later"))}</button><button type="button" class="primary" data-test="pwa-update-refresh"${ssrIncludeBooleanAttr(apiBusy.value) ? " disabled" : ""} data-v-a6e6e346>${ssrInterpolate(unref(t)("refresh"))}</button></div>`);
			else _push(`<!---->`);
			_push(`</div>`);
		};
	}
});
// src/components/PwaUpdateNotice.vue
var _sfc_setup$20 = PwaUpdateNotice_vue_vue_type_script_setup_true_lang_default.setup;
PwaUpdateNotice_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/PwaUpdateNotice.vue");
	return _sfc_setup$20 ? _sfc_setup$20(props, ctx) : void 0;
};
var PwaUpdateNotice_default = /*#__PURE__*/ _plugin_vue_export_helper_default(PwaUpdateNotice_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-a6e6e346"]]);
// src/components/auth/auth-credentials-copy.ts
var labels = [
	"loginIntro",
	"registerIntro",
	"emailHint",
	"passwordHint",
	"show",
	"hide",
	"remember",
	"rememberHint",
	"strength",
	"basic",
	"moderate",
	"strong",
	"policyAck",
	"needAck",
	"noAccount",
	"hasAccount",
	"credentialError",
	"registerError",
	"working",
	"sessionExpired"
];
var messages$1 = {
	th: "เข้าสู่บัญชีเพื่อใช้บริการ SocialOne|สร้างบัญชีเพื่อเริ่มใช้บริการ SocialOne|กรอกอีเมล|กรอกรหัสผ่าน|แสดงรหัสผ่าน|ซ่อนรหัสผ่าน|จดจำการเข้าสู่ระบบ|ยังปรับระยะเวลาเข้าสู่ระบบจากตัวเลือกนี้ไม่ได้|ความแข็งแรงของรหัสผ่านโดยประมาณ|พื้นฐาน|ปานกลาง|แข็งแรง|ฉันรับทราบข้อกำหนดการให้บริการและประกาศความเป็นส่วนตัวที่แสดงไว้|กรุณารับทราบข้อกำหนดและความเป็นส่วนตัวก่อนสมัคร|ยังไม่มีบัญชีใช่ไหม?|มีบัญชีแล้วใช่ไหม?|เข้าสู่ระบบไม่สำเร็จ ตรวจสอบอีเมลและรหัสผ่านแล้วลองใหม่|สมัครสมาชิกไม่สำเร็จ ตรวจสอบข้อมูลแล้วลองใหม่|กำลังดำเนินการ…|เซสชันหมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง",
	en: "Sign in to your account to use SocialOne services|Create an account to get started with SocialOne|Enter your email|Enter your password|Show password|Hide password|Remember me|This option cannot change the session duration yet|Estimated password strength|Basic|Moderate|Strong|I acknowledge the displayed terms of service and privacy notice|Review and acknowledge the terms and privacy notice before registering|New to SocialOne?|Already have an account?|Sign-in failed. Check your email and password, then try again.|Registration failed. Check your information and try again.|Working…|Your session expired. Sign in again to continue.",
	"zh-hans": "登录账户以使用 SocialOne 服务|创建账户并开始使用 SocialOne|请输入电子邮箱|请输入密码|显示密码|隐藏密码|记住登录状态|此选项目前无法更改会话时长|预计密码强度|基础|中等|强|我已知悉所显示的服务条款和隐私声明|注册前请查阅并确认条款和隐私声明|还没有账户？|已有账户？|登录失败。请核对电子邮箱和密码后重试。|注册失败。请检查填写的信息后重试。|正在处理…|会话已过期。请重新登录。",
	"zh-hant": "登入帳戶以使用 SocialOne 服務|建立帳戶並開始使用 SocialOne|請輸入電子郵件|請輸入密碼|顯示密碼|隱藏密碼|記住登入狀態|此選項目前無法更改工作階段時間|預估密碼強度|基本|中等|強|我已知悉所顯示的服務條款與隱私權聲明|註冊前請查閱並確認條款與隱私權聲明|還沒有帳戶？|已有帳戶？|登入失敗。請核對電子郵件與密碼後重試。|註冊失敗。請檢查填寫的資料後重試。|正在處理…|工作階段已過期。請重新登入。",
	ja: "アカウントにサインインして SocialOne のサービスを利用する|アカウントを作成して SocialOne を始める|メールアドレスを入力|パスワードを入力|パスワードを表示|パスワードを非表示|ログイン状態を保持|この項目ではセッションの有効時間を変更できません|パスワードの強度の目安|基本|中程度|強い|表示された利用規約とプライバシー通知を確認しました|登録する前に利用規約とプライバシー通知をご確認ください|アカウントをお持ちでない方|アカウントをお持ちの方|ログインできませんでした。メールアドレスとパスワードを確認してください。|登録できませんでした。入力内容をご確認ください。|処理中…|セッションの有効期限が切れました。再度ログインしてください。",
	ko: "계정에 로그인하여 SocialOne 서비스를 이용하세요|계정을 만들고 SocialOne을 시작하세요|이메일 입력|비밀번호 입력|비밀번호 표시|비밀번호 숨기기|로그인 상태 기억하기|이 옵션으로 세션 지속 시간을 변경할 수 없습니다|예상 비밀번호 강도|기본|보통|강함|표시된 이용 약관 및 개인정보 안내를 확인했습니다|가입하기 전에 이용 약관과 개인정보 안내를 확인하세요|계정이 없으신가요?|이미 계정이 있나요?|로그인에 실패했습니다. 이메일과 비밀번호를 확인하세요.|가입에 실패했습니다. 입력 정보를 확인한 후 다시 시도하세요.|처리 중…|세션이 만료되었습니다. 다시 로그인하세요.",
	id: "Masuk ke akun untuk menggunakan layanan SocialOne|Buat akun untuk mulai menggunakan SocialOne|Masukkan email|Masukkan kata sandi|Tampilkan kata sandi|Sembunyikan kata sandi|Ingat saya|Opsi ini belum dapat mengubah durasi sesi|Perkiraan kekuatan kata sandi|Dasar|Sedang|Kuat|Saya telah membaca ketentuan layanan dan pemberitahuan privasi yang ditampilkan|Tinjau dan setujui ketentuan serta pemberitahuan privasi sebelum mendaftar|Belum punya akun?|Sudah punya akun?|Gagal masuk. Periksa email dan kata sandi lalu coba lagi.|Pendaftaran gagal. Periksa informasi Anda dan coba lagi.|Sedang diproses…|Sesi telah berakhir. Masuk kembali untuk melanjutkan.",
	ms: "Log masuk ke akaun untuk menggunakan perkhidmatan SocialOne|Cipta akaun untuk bermula dengan SocialOne|Masukkan e-mel|Masukkan kata laluan|Tunjukkan kata laluan|Sembunyikan kata laluan|Ingat saya|Pilihan ini belum boleh menukar tempoh sesi|Anggaran kekuatan kata laluan|Asas|Sederhana|Kuat|Saya telah membaca terma perkhidmatan dan notis privasi yang dipaparkan|Semak dan sahkan terma serta notis privasi sebelum mendaftar|Belum ada akaun?|Sudah ada akaun?|Log masuk gagal. Semak e-mel dan kata laluan, kemudian cuba lagi.|Pendaftaran gagal. Semak maklumat anda dan cuba lagi.|Sedang diproses…|Sesi anda telah tamat. Log masuk sekali lagi untuk meneruskan.",
	vi: "Đăng nhập tài khoản để sử dụng dịch vụ SocialOne|Tạo tài khoản để bắt đầu với SocialOne|Nhập email|Nhập mật khẩu|Hiện mật khẩu|Ẩn mật khẩu|Ghi nhớ đăng nhập|Tùy chọn này chưa thể thay đổi thời hạn phiên|Độ mạnh mật khẩu ước tính|Cơ bản|Trung bình|Mạnh|Tôi đã đọc điều khoản dịch vụ và thông báo quyền riêng tư hiển thị|Hãy đọc và xác nhận điều khoản và thông báo quyền riêng tư trước khi đăng ký|Bạn chưa có tài khoản?|Bạn đã có tài khoản?|Đăng nhập thất bại. Hãy kiểm tra email và mật khẩu rồi thử lại.|Đăng ký thất bại. Hãy kiểm tra thông tin rồi thử lại.|Đang xử lý…|Phiên đã hết hạn. Hãy đăng nhập lại để tiếp tục.",
	es: "Inicia sesión en tu cuenta para usar los servicios de SocialOne|Crea una cuenta para empezar a usar SocialOne|Introduce tu correo electrónico|Introduce tu contraseña|Mostrar contraseña|Ocultar contraseña|Recordarme|Esta opción aún no permite cambiar la duración de la sesión|Seguridad estimada de la contraseña|Básica|Moderada|Fuerte|Confirmo que he leído las condiciones del servicio y el aviso de privacidad mostrados|Lee y confirma las condiciones y el aviso de privacidad antes de registrarte|¿No tienes una cuenta?|¿Ya tienes una cuenta?|No se pudo iniciar sesión. Comprueba el correo y la contraseña e inténtalo de nuevo.|No se pudo completar el registro. Comprueba tus datos e inténtalo de nuevo.|Procesando…|Tu sesión ha caducado. Vuelve a iniciar sesión para continuar.",
	pt: "Entre na sua conta para usar os serviços da SocialOne|Crie uma conta para começar a usar a SocialOne|Digite seu e-mail|Digite sua senha|Mostrar senha|Ocultar senha|Lembrar de mim|Esta opção ainda não altera a duração da sessão|Força estimada da senha|Básica|Moderada|Forte|Estou ciente dos termos de serviço e do aviso de privacidade apresentados|Leia e confirme os termos e o aviso de privacidade antes de se cadastrar|Ainda não tem conta?|Já tem uma conta?|Falha ao entrar. Verifique seu e-mail e senha e tente novamente.|Falha no cadastro. Confira seus dados e tente novamente.|Processando…|Sua sessão expirou. Entre novamente para continuar.",
	fr: "Connectez-vous pour utiliser les services de SocialOne|Créez un compte pour commencer à utiliser SocialOne|Saisissez votre adresse e-mail|Saisissez votre mot de passe|Afficher le mot de passe|Masquer le mot de passe|Se souvenir de moi|Cette option ne modifie pas encore la durée de la session|Robustesse estimée du mot de passe|Basique|Moyenne|Forte|Je reconnais avoir pris connaissance des conditions et de l’avis de confidentialité affichés|Lisez et confirmez les conditions et l’avis de confidentialité avant de vous inscrire|Pas encore de compte ?|Vous avez déjà un compte ?|Connexion impossible. Vérifiez votre adresse e-mail et votre mot de passe.|Inscription impossible. Vérifiez vos informations et réessayez.|Traitement en cours…|Votre session a expiré. Connectez-vous à nouveau pour continuer.",
	de: "Melde dich an, um SocialOne-Dienste zu nutzen|Erstelle ein Konto, um mit SocialOne loszulegen|E-Mail-Adresse eingeben|Passwort eingeben|Passwort anzeigen|Passwort ausblenden|Angemeldet bleiben|Diese Option kann die Sitzungsdauer noch nicht ändern|Geschätzte Passwortstärke|Einfach|Mittel|Stark|Ich habe die angezeigten Nutzungsbedingungen und Datenschutzhinweise zur Kenntnis genommen|Lies und bestätige die Bedingungen und Datenschutzhinweise vor der Registrierung|Noch kein Konto?|Du hast schon ein Konto?|Anmeldung fehlgeschlagen. Prüfe E-Mail und Passwort und versuche es erneut.|Registrierung fehlgeschlagen. Prüfe deine Angaben und versuche es erneut.|Wird verarbeitet…|Deine Sitzung ist abgelaufen. Melde dich erneut an.",
	ar: "سجّل الدخول إلى حسابك لاستخدام خدمات SocialOne|أنشئ حسابًا لبدء استخدام SocialOne|أدخل بريدك الإلكتروني|أدخل كلمة المرور|إظهار كلمة المرور|إخفاء كلمة المرور|تذكرني|لا يغيّر هذا الخيار مدة الجلسة حاليًا|القوة المقدّرة لكلمة المرور|أساسية|متوسطة|قوية|أقر بالاطلاع على شروط الخدمة وإشعار الخصوصية المعروضين|اطّلع على الشروط وإشعار الخصوصية وأقر بهما قبل التسجيل|ليس لديك حساب؟|هل لديك حساب بالفعل؟|تعذّر تسجيل الدخول. تحقق من البريد الإلكتروني وكلمة المرور وحاول مجددًا.|تعذّر التسجيل. تحقق من بياناتك وحاول مجددًا.|جارٍ التنفيذ…|انتهت جلستك. سجّل الدخول مرة أخرى للمتابعة."
};
function authCredentialsCopy(locale) {
	const values = (messages$1[localeCode(locale)] ?? messages$1.en).split("|");
	return Object.fromEntries(labels.map((key, index) => [key, values[index]]));
}
// src/components/auth/AuthPasswordInput.vue?vue&type=script&setup=true&lang.ts
var AuthPasswordInput_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "AuthPasswordInput",
	__ssrInlineRender: true,
	props: /*@__PURE__*/ mergeModels({
		label: {},
		autocomplete: { default: "current-password" },
		minlength: { default: 8 },
		id: {},
		describedby: {},
		placeholder: {},
		name: {}
	}, {
		"modelValue": { required: true },
		"modelModifiers": {}
	}),
	emits: ["update:modelValue"],
	setup(__props) {
		const props = __props;
		const value = useModel(__props, "modelValue");
		const inputId = useId();
		const { locale } = useI18n();
		const labels = computed(() => authCredentialsCopy(locale.value));
		const visible = ref(false);
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<div${ssrRenderAttrs(mergeProps({ class: "auth-field" }, _attrs))}><div class="auth-field-label"><label${ssrRenderAttr("for", props.id || unref(inputId))}>${ssrInterpolate(props.label)}</label>`);
			ssrRenderSlot(_ctx.$slots, "label-end", {}, null, _push, _parent);
			_push(`</div><div class="auth-input auth-password">`);
			_push(ssrRenderComponent(unref(LockKeyhole), {
				size: 19,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`<input${ssrRenderAttr("id", props.id || unref(inputId))}${ssrRenderDynamicModel(visible.value ? "text" : "password", value.value, void 0)}${ssrRenderAttr("type", visible.value ? "text" : "password")}${ssrRenderAttr("name", props.name)}${ssrRenderAttr("autocomplete", props.autocomplete)}${ssrRenderAttr("minlength", props.minlength)}${ssrRenderAttr("placeholder", props.placeholder || labels.value.passwordHint)}${ssrRenderAttr("aria-describedby", props.describedby)} maxlength="128" autocapitalize="off" spellcheck="false" required dir="auto"><button type="button" class="auth-password-toggle"${ssrRenderAttr("aria-label", visible.value ? labels.value.hide : labels.value.show)}${ssrRenderAttr("aria-controls", props.id || unref(inputId))}${ssrRenderAttr("aria-pressed", visible.value)}>`);
			if (visible.value) _push(ssrRenderComponent(unref(EyeOff), {
				size: 19,
				"aria-hidden": "true"
			}, null, _parent));
			else _push(ssrRenderComponent(unref(Eye), {
				size: 19,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`</button></div></div>`);
		};
	}
});
// src/components/auth/AuthPasswordInput.vue
var _sfc_setup$19 = AuthPasswordInput_vue_vue_type_script_setup_true_lang_default.setup;
AuthPasswordInput_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/auth/AuthPasswordInput.vue");
	return _sfc_setup$19 ? _sfc_setup$19(props, ctx) : void 0;
};
var AuthPasswordInput_default = AuthPasswordInput_vue_vue_type_script_setup_true_lang_default;
// src/components/auth/AuthPasswordStrength.vue?vue&type=script&setup=true&lang.ts
var AuthPasswordStrength_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "AuthPasswordStrength",
	__ssrInlineRender: true,
	props: {
		password: {},
		id: {}
	},
	setup(__props) {
		const props = __props;
		const { locale } = useI18n();
		const labels = computed(() => authCredentialsCopy(locale.value));
		const strength = computed(() => {
			if (!props.password.length) return 0;
			if (props.password.length < 8 || /^(.)(\1)+$/su.test(props.password)) return 1;
			const groups = [
				/\p{Ll}/u,
				/\p{Lu}/u,
				/\p{N}/u,
				/[^\p{L}\p{N}\s]/u
			].filter((pattern) => pattern.test(props.password)).length;
			return props.password.length >= 14 || props.password.length >= 12 && groups >= 3 ? 3 : 2;
		});
		const reading = computed(() => [
			null,
			labels.value.basic,
			labels.value.moderate,
			labels.value.strong
		][strength.value]);
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<div${ssrRenderAttrs(mergeProps({
				id: props.id,
				class: "auth-strength"
			}, _attrs))} data-v-d8dc9a35><div class="auth-strength-label" data-v-d8dc9a35><span data-v-d8dc9a35>${ssrInterpolate(labels.value.strength)}</span>`);
			if (reading.value) _push(`<strong data-v-d8dc9a35>${ssrInterpolate(reading.value)}</strong>`);
			else _push(`<!---->`);
			_push(`</div><meter class="auth-strength-meter"${ssrRenderAttr("value", strength.value)} max="3"${ssrRenderAttr("aria-label", labels.value.strength)}${ssrRenderAttr("aria-valuetext", reading.value || void 0)} data-v-d8dc9a35></meter></div>`);
		};
	}
});
// src/components/auth/AuthPasswordStrength.vue
var _sfc_setup$18 = AuthPasswordStrength_vue_vue_type_script_setup_true_lang_default.setup;
AuthPasswordStrength_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/auth/AuthPasswordStrength.vue");
	return _sfc_setup$18 ? _sfc_setup$18(props, ctx) : void 0;
};
var AuthPasswordStrength_default = /*#__PURE__*/ _plugin_vue_export_helper_default(AuthPasswordStrength_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-d8dc9a35"]]);
// src/components/auth/auth-extra-copy.ts
var keys = [
	"providers",
	"unavailable",
	"recoveryIntro",
	"resetIntro",
	"invalidLink",
	"anotherLink",
	"previewSecurity"
];
var rows = {
	th: "เข้าสู่ระบบด้วยบัญชีอื่น|ยังไม่เปิดให้เข้าสู่ระบบด้วย Google, Discord หรือ Apple|กรอกอีเมลของบัญชีเพื่อขอลิงก์ตั้งรหัสผ่านใหม่|ตั้งรหัสผ่านใหม่อย่างน้อย 10 ตัวอักษร|ลิงก์ไม่ถูกต้องหรือหมดอายุ กรุณาขอลิงก์ใหม่|ขอลิงก์ใหม่|ทดลองหน้าการยืนยันบัญชี",
	en: "Sign in with another account|Google, Discord and Apple sign-in are currently unavailable.|Enter your account email to request a password reset link.|Choose a new password with at least 10 characters.|This link is invalid or expired. Request a new link.|Request another link|Preview account verification",
	ar: "تسجيل الدخول بحساب آخر|تسجيل الدخول عبر Google أو Discord أو Apple غير متاح حاليًا.|أدخل بريد حسابك لطلب رابط إعادة تعيين كلمة المرور.|اختر كلمة مرور جديدة تتكون من 10 أحرف على الأقل.|هذا الرابط غير صالح أو منتهي الصلاحية. اطلب رابطًا جديدًا.|طلب رابط آخر|معاينة التحقق من الحساب",
	de: "Mit einem anderen Konto anmelden|Die Anmeldung mit Google, Discord oder Apple ist derzeit nicht verfügbar.|Gib die E-Mail-Adresse deines Kontos an, um einen Link zum Zurücksetzen anzufordern.|Wähle ein neues Passwort mit mindestens 10 Zeichen.|Der Link ist ungültig oder abgelaufen. Fordere einen neuen Link an.|Neuen Link anfordern|Kontobestätigung in der Vorschau ansehen",
	es: "Inicia sesión con otra cuenta|El acceso con Google, Discord y Apple no está disponible por ahora.|Introduce el correo de tu cuenta para solicitar un enlace de restablecimiento.|Elige una nueva contraseña de al menos 10 caracteres.|El enlace no es válido o ha caducado. Solicita uno nuevo.|Solicitar otro enlace|Vista previa de la verificación de cuenta",
	fr: "Se connecter avec un autre compte|La connexion via Google, Discord ou Apple est actuellement indisponible.|Saisissez l’adresse e-mail de votre compte pour demander un lien de réinitialisation.|Choisissez un nouveau mot de passe d’au moins 10 caractères.|Le lien est invalide ou a expiré. Demandez-en un nouveau.|Demander un autre lien|Aperçu de la vérification du compte",
	id: "Masuk dengan akun lain|Masuk dengan Google, Discord, atau Apple belum tersedia.|Masukkan email akun Anda untuk meminta tautan setel ulang kata sandi.|Pilih kata sandi baru dengan setidaknya 10 karakter.|Tautan tidak valid atau kedaluwarsa. Minta tautan baru.|Minta tautan lain|Pratinjau verifikasi akun",
	ja: "別のアカウントでログイン|Google、Discord、Appleでのログインは現在利用できません。|再設定リンクを受け取るにはアカウントのメールアドレスを入力してください。|新しいパスワードを10文字以上で設定してください。|リンクが無効か期限切れです。新しいリンクをリクエストしてください。|新しいリンクをリクエスト|アカウント認証のプレビュー",
	ko: "다른 계정으로 로그인|Google, Discord, Apple 로그인은 현재 사용할 수 없습니다.|재설정 링크를 요청하려면 계정 이메일을 입력하세요.|새 비밀번호를 10자 이상으로 설정하세요.|링크가 유효하지 않거나 만료되었습니다. 새 링크를 요청하세요.|새 링크 요청|계정 인증 미리보기",
	ms: "Log masuk dengan akaun lain|Log masuk melalui Google, Discord atau Apple belum tersedia.|Masukkan e-mel akaun anda untuk meminta pautan tetapan semula.|Pilih kata laluan baharu dengan sekurang-kurangnya 10 aksara.|Pautan ini tidak sah atau telah tamat tempoh. Minta pautan baharu.|Minta pautan lain|Pratonton pengesahan akaun",
	pt: "Entre com outra conta|O acesso com Google, Discord ou Apple está indisponível no momento.|Informe o e-mail da sua conta para solicitar um link de redefinição.|Escolha uma nova senha com pelo menos 10 caracteres.|O link é inválido ou expirou. Solicite um novo link.|Solicitar outro link|Prévia da verificação de conta",
	vi: "Đăng nhập bằng tài khoản khác|Hiện chưa thể đăng nhập bằng Google, Discord hoặc Apple.|Nhập email tài khoản để yêu cầu liên kết đặt lại mật khẩu.|Chọn mật khẩu mới có ít nhất 10 ký tự.|Liên kết không hợp lệ hoặc đã hết hạn. Hãy yêu cầu liên kết mới.|Yêu cầu liên kết mới|Xem trước bước xác minh tài khoản",
	"zh-hans": "使用其他账号登录|暂不支持使用 Google、Discord 或 Apple 登录。|输入账号邮箱，以获取密码重置链接。|请设置至少包含 10 个字符的新密码。|链接无效或已过期。请申请新链接。|申请新链接|预览账号验证",
	"zh-hant": "使用其他帳號登入|目前無法使用 Google、Discord 或 Apple 登入。|請輸入帳號的電子郵件地址，索取密碼重設連結。|請設定至少包含 10 個字元的新密碼。|連結無效或已過期。請索取新連結。|索取新連結|預覽帳號驗證"
};
function authExtraCopy(locale) {
	const messages = (rows[localeCode(locale)] ?? rows.en).split("|");
	return Object.fromEntries(keys.map((key, index) => [key, messages[index]]));
}
// src/components/auth/AuthSocialPreview.vue?vue&type=script&setup=true&lang.ts
var AuthSocialPreview_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "AuthSocialPreview",
	__ssrInlineRender: true,
	setup(__props) {
		const { locale } = useI18n();
		const copy = computed(() => authExtraCopy(locale.value));
		const noticeId = useId();
		const providers = [
			"Google",
			"Discord",
			"Apple"
		];
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "auth-social auth-social-preview",
				"aria-label": copy.value.providers,
				"aria-describedby": unref(noticeId)
			}, _attrs))} data-v-e33adab6><p class="auth-social-heading" data-v-e33adab6>${ssrInterpolate(copy.value.providers)}</p><div class="auth-social-grid" data-v-e33adab6><!--[-->`);
			ssrRenderList(providers, (provider) => {
				_push(`<button type="button" class="auth-secondary" disabled${ssrRenderAttr("aria-describedby", unref(noticeId))} data-v-e33adab6>`);
				_push(ssrRenderComponent(unref(LockKeyhole), {
					size: 16,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<bdi data-v-e33adab6>${ssrInterpolate(provider)}</bdi></button>`);
			});
			_push(`<!--]--></div><p${ssrRenderAttr("id", unref(noticeId))} class="auth-footnote" data-v-e33adab6>${ssrInterpolate(copy.value.unavailable)}</p></section>`);
		};
	}
});
// src/components/auth/AuthSocialPreview.vue
var _sfc_setup$17 = AuthSocialPreview_vue_vue_type_script_setup_true_lang_default.setup;
AuthSocialPreview_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/auth/AuthSocialPreview.vue");
	return _sfc_setup$17 ? _sfc_setup$17(props, ctx) : void 0;
};
var AuthSocialPreview_default = /*#__PURE__*/ _plugin_vue_export_helper_default(AuthSocialPreview_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-e33adab6"]]);
// src/components/auth/AuthCredentialsForm.vue?vue&type=script&setup=true&lang.ts
var AuthCredentialsForm_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "AuthCredentialsForm",
	__ssrInlineRender: true,
	props: /*@__PURE__*/ mergeModels({
		busy: { type: Boolean },
		checked: { type: Boolean },
		registering: { type: Boolean },
		expired: { type: Boolean },
		passwordUpdated: { type: Boolean },
		error: {},
		switchTo: {}
	}, {
		"email": { required: true },
		"emailModifiers": {},
		"password": { required: true },
		"passwordModifiers": {},
		"confirmation": { required: true },
		"confirmationModifiers": {},
		"name": { required: true },
		"nameModifiers": {},
		"referral": { required: true },
		"referralModifiers": {},
		"terms": {
			type: Boolean,
			required: true
		},
		"termsModifiers": {}
	}),
	emits: /*@__PURE__*/ mergeModels([
		"submit",
		"switchAuth",
		"retry"
	], [
		"update:email",
		"update:password",
		"update:confirmation",
		"update:name",
		"update:referral",
		"update:terms"
	]),
	setup(__props, { emit: __emit }) {
		const props = __props;
		const email = useModel(__props, "email");
		const password = useModel(__props, "password");
		const confirmation = useModel(__props, "confirmation");
		const name = useModel(__props, "name");
		const referral = useModel(__props, "referral");
		const terms = useModel(__props, "terms");
		const { t, locale } = useI18n();
		const labels = computed(() => authCredentialsCopy(locale.value));
		const statusId = useId();
		const strengthId = useId();
		const rememberId = useId();
		const alert = computed(() => props.error || (props.expired ? labels.value.sessionExpired : ""));
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<div${ssrRenderAttrs(mergeProps({ class: "auth-credentials login-panel" }, _attrs))} data-v-d11859f0>`);
			if (props.passwordUpdated && !props.registering) _push(`<p class="auth-status" data-kind="success" role="status" data-v-d11859f0>${ssrInterpolate(unref(t)("customer.passwordChanged"))}</p>`);
			else _push(`<!---->`);
			_push(`<form class="auth-form"${ssrRenderAttr("data-auth-form", props.registering ? "register" : "login")}${ssrRenderAttr("aria-busy", props.busy)} data-v-d11859f0>`);
			if (props.registering) {
				_push(`<label class="auth-field" data-v-d11859f0><span data-v-d11859f0>${ssrInterpolate(unref(t)("ui.name"))}</span><span class="auth-input" data-v-d11859f0>`);
				_push(ssrRenderComponent(unref(UserRound), {
					size: 19,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<input${ssrRenderAttr("value", name.value)} name="name" required minlength="2" maxlength="80" autocomplete="name" data-v-d11859f0></span></label>`);
			} else _push(`<!---->`);
			_push(`<label class="auth-field" data-v-d11859f0><span data-v-d11859f0>${ssrInterpolate(unref(t)("ui.email"))}</span><span class="auth-input" data-v-d11859f0>`);
			_push(ssrRenderComponent(unref(Mail), {
				size: 19,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`<input${ssrRenderAttr("value", email.value)} name="email" type="email" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false" dir="ltr" maxlength="120"${ssrRenderAttr("placeholder", labels.value.emailHint)} required data-v-d11859f0></span></label>`);
			_push(ssrRenderComponent(AuthPasswordInput_default, {
				key: unref(locale) + (props.registering ? "-new" : "-existing"),
				modelValue: password.value,
				"onUpdate:modelValue": ($event) => password.value = $event,
				name: "password",
				label: unref(t)("ui.password"),
				autocomplete: props.registering ? "new-password" : "current-password",
				describedby: props.registering ? unref(strengthId) : void 0
			}, {
				"label-end": withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						if (!props.registering) _push(ssrRenderComponent(LocaleLink_default, {
							class: "auth-inline-link",
							to: "/recovery"
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) _push(`${ssrInterpolate(unref(t)("customer.recovery"))}`);
								else return [createTextVNode(toDisplayString$1(unref(t)("customer.recovery")), 1)];
							}),
							_: 1
						}, _parent, _scopeId));
						else _push(`<!---->`);
					} else return [!props.registering ? (openBlock(), createBlock(LocaleLink_default, {
						key: 0,
						class: "auth-inline-link",
						to: "/recovery"
					}, {
						default: withCtx(() => [createTextVNode(toDisplayString$1(unref(t)("customer.recovery")), 1)]),
						_: 1
					})) : createCommentVNode("", true)];
				}),
				_: 1
			}, _parent));
			if (props.registering) {
				_push(`<!--[-->`);
				_push(ssrRenderComponent(AuthPasswordStrength_default, {
					id: unref(strengthId),
					password: password.value
				}, null, _parent));
				_push(ssrRenderComponent(AuthPasswordInput_default, {
					modelValue: confirmation.value,
					"onUpdate:modelValue": ($event) => confirmation.value = $event,
					name: "confirm-password",
					label: unref(t)("ui.confirmPassword"),
					autocomplete: "new-password"
				}, null, _parent));
				_push(`<label class="auth-field" data-v-d11859f0><span data-v-d11859f0>${ssrInterpolate(unref(t)("ui.referral"))}</span><span class="auth-input" data-v-d11859f0><input${ssrRenderAttr("value", referral.value)} name="referral" maxlength="40" autocomplete="off" dir="auto" data-v-d11859f0></span></label><div class="auth-policy" data-v-d11859f0><label class="auth-consent" data-v-d11859f0><input${ssrRenderDynamicModel("checkbox", terms.value, void 0)} type="checkbox" required data-v-d11859f0> <span data-v-d11859f0>${ssrInterpolate(labels.value.policyAck)}</span></label><div class="auth-policies" data-v-d11859f0>`);
				_push(ssrRenderComponent(LocaleLink_default, {
					class: "auth-inline-link",
					to: "/policies/terms",
					target: "_blank",
					rel: "noopener"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(t)("businessPages.page.terms.title"))}`);
						else return [createTextVNode(toDisplayString$1(unref(t)("businessPages.page.terms.title")), 1)];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(LocaleLink_default, {
					class: "auth-inline-link",
					to: "/policies/privacy",
					target: "_blank",
					rel: "noopener"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(t)("businessPages.page.privacy.title"))}`);
						else return [createTextVNode(toDisplayString$1(unref(t)("businessPages.page.privacy.title")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</div></div><!--]-->`);
			} else _push(`<div class="auth-remember" data-v-d11859f0><label class="auth-consent" data-v-d11859f0><input type="checkbox" disabled${ssrRenderAttr("aria-describedby", unref(rememberId))} data-v-d11859f0> <span data-v-d11859f0>${ssrInterpolate(labels.value.remember)}</span></label><small${ssrRenderAttr("id", unref(rememberId))} data-v-d11859f0>${ssrInterpolate(labels.value.rememberHint)}</small></div>`);
			if (alert.value) {
				_push(`<p${ssrRenderAttr("id", unref(statusId))} class="auth-status" data-kind="error" role="alert" data-v-d11859f0>`);
				_push(ssrRenderComponent(unref(CircleAlert), {
					size: 18,
					"aria-hidden": "true"
				}, null, _parent));
				_push(` ${ssrInterpolate(alert.value)}</p>`);
			} else _push(`<!---->`);
			_push(`<button class="auth-primary" type="submit"${ssrIncludeBooleanAttr(props.busy || !props.checked) ? " disabled" : ""}${ssrRenderAttr("aria-describedby", alert.value ? unref(statusId) : void 0)} data-v-d11859f0>`);
			if (props.busy || !props.checked && !props.error) _push(ssrRenderComponent(unref(LoaderCircle), {
				size: 20,
				"aria-hidden": "true"
			}, null, _parent));
			else _push(ssrRenderComponent(unref(ArrowRight), {
				size: 20,
				"aria-hidden": "true"
			}, null, _parent));
			_push(` ${ssrInterpolate(props.busy ? labels.value.working : !props.checked && !props.error ? unref(t)("ui.checkingSession") : props.registering ? unref(t)("ui.register") : unref(t)("common.login"))}</button></form>`);
			if (!props.checked && props.error) _push(`<button class="auth-secondary" type="button" data-auth-retry data-v-d11859f0>${ssrInterpolate(unref(t)("ui.retry"))}</button>`);
			else _push(`<!---->`);
			_push(ssrRenderComponent(AuthSocialPreview_default, null, null, _parent));
			_push(`<p class="auth-switch" data-v-d11859f0><span data-v-d11859f0>${ssrInterpolate(props.registering ? labels.value.hasAccount : labels.value.noAccount)}</span>`);
			if (props.switchTo && !props.busy) _push(ssrRenderComponent(LocaleLink_default, {
				class: "auth-inline-link",
				to: props.switchTo,
				replace: ""
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`${ssrInterpolate(props.registering ? unref(t)("ui.backToLogin") : unref(t)("ui.register"))}`);
					else return [createTextVNode(toDisplayString$1(props.registering ? unref(t)("ui.backToLogin") : unref(t)("ui.register")), 1)];
				}),
				_: 1
			}, _parent));
			else _push(`<button class="auth-inline-link" type="button"${ssrIncludeBooleanAttr(props.busy) ? " disabled" : ""} data-v-d11859f0>${ssrInterpolate(props.registering ? unref(t)("ui.backToLogin") : unref(t)("ui.register"))}</button>`);
			_push(`</p></div>`);
		};
	}
});
// src/components/auth/AuthCredentialsForm.vue
var _sfc_setup$16 = AuthCredentialsForm_vue_vue_type_script_setup_true_lang_default.setup;
AuthCredentialsForm_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/auth/AuthCredentialsForm.vue");
	return _sfc_setup$16 ? _sfc_setup$16(props, ctx) : void 0;
};
var AuthCredentialsForm_default = /*#__PURE__*/ _plugin_vue_export_helper_default(AuthCredentialsForm_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-d11859f0"]]);
// src/assets/auth/socialone-auth-hero.jpg
var socialone_auth_hero_default = "/v4/assets/socialone-auth-hero-CwphjeXb.jpg";
// src/components/auth/auth-layout-copy.ts
var messages = {
	th: [
		"ศูนย์รวมบริการดิจิทัลและเกม",
		"เข้าถึงบัญชีได้สะดวก",
		"จัดการบัญชีและติดตามรายการของคุณ",
		"บริการหลากหลาย",
		"เติมเกม โซเชียล และอุปกรณ์เกมมิ่ง",
		"เลือกตามงบของคุณ",
		"ดูราคาและโปรโมชันก่อนตัดสินใจ",
		"นโยบายความเป็นส่วนตัว"
	],
	en: [
		"Your hub for gaming and digital services",
		"Easy account access",
		"Manage your account and track your activity",
		"A range of services",
		"Game top-ups, social services, and gaming gear",
		"Find options for your budget",
		"Review prices and offers before you decide",
		"Privacy policy"
	],
	ar: [
		"وجهتك للألعاب والخدمات الرقمية",
		"دخول سهل إلى الحساب",
		"أدر حسابك وتابع نشاطك",
		"خدمات متنوعة",
		"شحن الألعاب وخدمات التواصل ومعدات الألعاب",
		"خيارات تناسب ميزانيتك",
		"اطّلع على الأسعار والعروض قبل الاختيار",
		"سياسة الخصوصية"
	],
	de: [
		"Deine Plattform für Gaming und digitale Dienste",
		"Einfacher Kontozugriff",
		"Verwalte dein Konto und behalte deine Aktivitäten im Blick",
		"Vielfältige Dienste",
		"Spielguthaben, Social-Media-Dienste und Gaming-Zubehör",
		"Passende Optionen für dein Budget",
		"Prüfe Preise und Angebote vor deiner Auswahl",
		"Datenschutz"
	],
	es: [
		"Tu centro de juegos y servicios digitales",
		"Acceso sencillo a tu cuenta",
		"Gestiona tu cuenta y consulta tu actividad",
		"Servicios variados",
		"Recargas de juegos, servicios sociales y accesorios de juego",
		"Opciones para tu presupuesto",
		"Consulta los precios y las ofertas antes de decidir",
		"Política de privacidad"
	],
	fr: [
		"Votre espace jeux et services numériques",
		"Accédez facilement à votre compte",
		"Gérez votre compte et suivez votre activité",
		"Des services variés",
		"Recharges de jeux, services sociaux et accessoires de jeu",
		"Des options adaptées à votre budget",
		"Consultez les prix et les offres avant de choisir",
		"Politique de confidentialité"
	],
	id: [
		"Pusat gim dan layanan digital Anda",
		"Akses akun dengan mudah",
		"Kelola akun dan pantau aktivitas Anda",
		"Beragam layanan",
		"Isi ulang gim, layanan sosial, dan perlengkapan gim",
		"Pilihan sesuai anggaran Anda",
		"Cek harga dan promo sebelum memilih",
		"Kebijakan privasi"
	],
	ja: [
		"ゲームとデジタルサービスの総合サイト",
		"アカウントにかんたんアクセス",
		"アカウントの管理と利用履歴の確認",
		"幅広いサービス",
		"ゲームチャージ、SNSサービス、ゲーミング機器",
		"予算に合ったサービスを探す",
		"選ぶ前に価格やキャンペーンを確認",
		"プライバシーポリシー"
	],
	ko: [
		"게임과 디지털 서비스를 한곳에서",
		"간편한 계정 접근",
		"계정을 관리하고 이용 내역을 확인하세요",
		"다양한 서비스",
		"게임 충전, 소셜 서비스, 게이밍 장비",
		"예산에 맞는 선택",
		"결정하기 전에 가격과 혜택을 확인하세요",
		"개인정보 처리방침"
	],
	ms: [
		"Pusat permainan dan perkhidmatan digital anda",
		"Akses akaun dengan mudah",
		"Urus akaun dan pantau aktiviti anda",
		"Pelbagai perkhidmatan",
		"Tambah nilai permainan, perkhidmatan sosial dan peralatan permainan",
		"Pilihan mengikut bajet anda",
		"Semak harga dan tawaran sebelum memilih",
		"Dasar privasi"
	],
	pt: [
		"Seu espaço de jogos e serviços digitais",
		"Acesso fácil à sua conta",
		"Gerencie sua conta e acompanhe suas atividades",
		"Diversos serviços",
		"Recargas de jogos, serviços sociais e acessórios gamer",
		"Opções para seu orçamento",
		"Confira preços e ofertas antes de decidir",
		"Política de privacidade"
	],
	vi: [
		"Trung tâm trò chơi và dịch vụ số của bạn",
		"Dễ dàng truy cập tài khoản",
		"Quản lý tài khoản và theo dõi hoạt động",
		"Dịch vụ đa dạng",
		"Nạp game, dịch vụ mạng xã hội và thiết bị chơi game",
		"Lựa chọn phù hợp với ngân sách",
		"Xem giá và ưu đãi trước khi quyết định",
		"Chính sách quyền riêng tư"
	],
	"zh-hans": [
		"您的游戏和数字服务平台",
		"便捷访问账户",
		"管理账户并查看活动记录",
		"多种服务可选",
		"游戏充值、社交服务与游戏装备",
		"寻找适合预算的选项",
		"选择前查看价格和优惠",
		"隐私政策"
	],
	"zh-hant": [
		"您的遊戲與數位服務平台",
		"輕鬆存取帳戶",
		"管理帳戶並查看活動記錄",
		"多種服務可選",
		"遊戲儲值、社群服務與遊戲裝備",
		"尋找符合預算的選項",
		"選擇前查看價格和優惠",
		"隱私權政策"
	]
};
function authLayoutCopy(locale) {
	const normalized = localeCode(locale);
	const [tagline, accessTitle, accessBody, servicesTitle, servicesBody, offersTitle, offersBody, privacy] = Object.hasOwn(messages, normalized) ? messages[normalized] : messages.en;
	return {
		tagline,
		accessTitle,
		accessBody,
		servicesTitle,
		servicesBody,
		offersTitle,
		offersBody,
		privacy
	};
}
// src/components/auth/AuthLayout.vue?vue&type=script&setup=true&lang.ts
var AuthLayout_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "AuthLayout",
	__ssrInlineRender: true,
	props: {
		title: {},
		subtitle: {},
		artwork: {},
		showFeatures: {
			type: Boolean,
			default: true
		}
	},
	setup(__props) {
		const props = __props;
		const { locale, t } = useI18n();
		const headingId = useId();
		const words = computed(() => authLayoutCopy(locale.value));
		const brand = computed(() => websiteSettings.value.brand.name);
		const features = computed(() => [
			{
				icon: Zap,
				title: words.value.accessTitle,
				detail: words.value.accessBody
			},
			{
				icon: Gamepad2,
				title: words.value.servicesTitle,
				detail: words.value.servicesBody
			},
			{
				icon: Tag,
				title: words.value.offersTitle,
				detail: words.value.offersBody
			}
		]);
		const helpLinks = computed(() => [
			{
				icon: ShieldCheck,
				label: words.value.privacy,
				path: "/policies/privacy"
			},
			{
				icon: Headphones,
				label: t("common.help"),
				path: "/help"
			},
			{
				icon: ArrowRight,
				label: t("common.backHome"),
				path: "/"
			}
		]);
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "auth-layout",
				"aria-labelledby": unref(headingId)
			}, _attrs))}><img class="auth-layout__artwork"${ssrRenderAttr("src", props.artwork || unref(socialone_auth_hero_default))} alt="" decoding="async" fetchpriority="high"><div class="auth-layout__inner"><div class="auth-layout__brand-panel"><div class="auth-layout__brand"><img${ssrRenderAttr("src", unref(brand_icon_default))} width="35" height="35" alt=""><bdi>${ssrInterpolate(brand.value)}</bdi></div><div class="auth-layout__display-title" aria-hidden="true">${ssrInterpolate(__props.title)} <span><bdi>${ssrInterpolate(brand.value)}</bdi></span></div><p class="auth-layout__tagline">${ssrInterpolate(words.value.tagline)}</p>`);
			if (__props.showFeatures) {
				_push(`<ul class="auth-layout__features"><!--[-->`);
				ssrRenderList(features.value, (feature) => {
					_push(`<li><span class="auth-layout__feature-icon">`);
					ssrRenderVNode(_push, createVNode(resolveDynamicComponent(feature.icon), {
						size: 24,
						"aria-hidden": "true"
					}, null), _parent);
					_push(`</span><span><strong>${ssrInterpolate(feature.title)}</strong><small>${ssrInterpolate(feature.detail)}</small></span></li>`);
				});
				_push(`<!--]--></ul>`);
			} else _push(`<!---->`);
			_push(`</div><div class="auth-layout__form-column"><div class="auth-layout__card"><header class="auth-layout__card-heading"><div class="auth-layout__card-brand" aria-hidden="true"><img${ssrRenderAttr("src", unref(brand_icon_default))} width="53" height="53" alt="">`);
			if (brand.value === "SocialOne") _push(`<span><bdi>Social<span>One</span></bdi></span>`);
			else _push(`<bdi>${ssrInterpolate(brand.value)}</bdi>`);
			_push(`</div><h1${ssrRenderAttr("id", unref(headingId))}>${ssrInterpolate(__props.title)}</h1>`);
			if (__props.subtitle) _push(`<p>${ssrInterpolate(__props.subtitle)}</p>`);
			else _push(`<!---->`);
			_push(`</header>`);
			ssrRenderSlot(_ctx.$slots, "default", {}, null, _push, _parent);
			ssrRenderSlot(_ctx.$slots, "footer", {}, null, _push, _parent);
			_push(`</div><div class="auth-layout__service-links"><!--[-->`);
			ssrRenderList(helpLinks.value, (link) => {
				_push(ssrRenderComponent(LocaleLink_default, {
					key: link.path,
					to: link.path
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							ssrRenderVNode(_push, createVNode(resolveDynamicComponent(link.icon), {
								size: 22,
								"aria-hidden": "true"
							}, null), _parent, _scopeId);
							_push(`<span${_scopeId}>${ssrInterpolate(link.label)}</span>`);
						} else return [(openBlock(), createBlock(resolveDynamicComponent(link.icon), {
							size: 22,
							"aria-hidden": "true"
						})), createVNode("span", null, toDisplayString$1(link.label), 1)];
					}),
					_: 2
				}, _parent));
			});
			_push(`<!--]--></div></div></div></section>`);
		};
	}
});
// src/components/auth/AuthLayout.vue
var _sfc_setup$15 = AuthLayout_vue_vue_type_script_setup_true_lang_default.setup;
AuthLayout_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/auth/AuthLayout.vue");
	return _sfc_setup$15 ? _sfc_setup$15(props, ctx) : void 0;
};
var AuthLayout_default = AuthLayout_vue_vue_type_script_setup_true_lang_default;
// src/components/CustomerNavigation.vue?vue&type=script&setup=true&lang.ts
var CustomerNavigation_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "CustomerNavigation",
	__ssrInlineRender: true,
	setup(__props) {
		const route = useRoute();
		const { locale } = useI18n();
		const session = useSession();
		const expanded = ref(false);
		const toggle = ref();
		const menu = ref();
		function closeMenu() {
			if (!expanded.value) return;
			if (toggle.value?.getClientRects().length && menu.value?.contains(document.activeElement)) toggle.value.focus();
			expanded.value = false;
		}
		function isCurrent(path) {
			const currentPath = stripLocale(route.path);
			return currentPath === "/" + path || currentPath.startsWith("/" + path + "/");
		}
		watch(() => stripLocale(route.path), closeMenu);
		const groups = [
			{
				icon: LayoutDashboard,
				links: [["account", "account"], ["notifications", "notifications"]]
			},
			{
				icon: Wallet,
				links: [
					["wallet", "wallet"],
					["deposit", "deposit"],
					["history", "history"],
					["payments", "payments"],
					["refunds", "refunds"]
				]
			},
			{
				icon: ShoppingBag,
				links: [
					["cart", "cart"],
					["purchases", "purchases"],
					["wishlist", "wishlist"],
					["followed-games", "followedGames"],
					["membership", "membership"]
				]
			},
			{
				icon: CircleHelp,
				links: [["support", "support"]]
			}
		];
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<nav${ssrRenderAttrs(mergeProps({
				class: "customer-navigation",
				"aria-label": _ctx.$t("customer.account")
			}, _attrs))} data-v-58d50e9c><button type="button" class="customer-menu-toggle" aria-controls="customer-menu-links"${ssrRenderAttr("aria-expanded", expanded.value)} data-v-58d50e9c><span data-v-58d50e9c>${ssrInterpolate(_ctx.$t("customer.account"))}</span>`);
			_push(ssrRenderComponent(unref(ChevronDown), {
				size: 17,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`</button><div id="customer-menu-links" class="${ssrRenderClass([{ "is-expanded": expanded.value }, "customer-menu"])}" data-v-58d50e9c><!--[-->`);
			ssrRenderList(groups, (group) => {
				_push(`<div class="customer-menu-group" data-v-58d50e9c>`);
				ssrRenderVNode(_push, createVNode(resolveDynamicComponent(group.icon), {
					class: "customer-menu-icon",
					size: 17,
					"aria-hidden": "true"
				}, null), _parent);
				_push(`<!--[-->`);
				ssrRenderList(group.links, ([path, key]) => {
					_push(ssrRenderComponent(_component_LocaleLink, {
						key: path,
						to: "/" + path,
						"aria-current": isCurrent(path) ? "page" : void 0,
						"aria-label": path === "notifications" ? _ctx.$t("notifications.bell", { count: unref(session).unreadNotifications }) : void 0
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								_push(`<span data-v-58d50e9c${_scopeId}>${ssrInterpolate(key === "account" ? unref(myAccountCopy)(unref(locale)).title : _ctx.$t("customer." + key))}</span>`);
								if (path === "notifications" && unref(session).unreadNotifications) _push(`<span class="customer-menu-badge" aria-hidden="true" data-v-58d50e9c${_scopeId}>${ssrInterpolate(unref(session).unreadNotifications > 99 ? "99+" : unref(session).unreadNotifications)}</span>`);
								else _push(`<!---->`);
							} else return [createVNode("span", null, toDisplayString$1(key === "account" ? unref(myAccountCopy)(unref(locale)).title : _ctx.$t("customer." + key)), 1), path === "notifications" && unref(session).unreadNotifications ? (openBlock(), createBlock("span", {
								key: 0,
								class: "customer-menu-badge",
								"aria-hidden": "true"
							}, toDisplayString$1(unref(session).unreadNotifications > 99 ? "99+" : unref(session).unreadNotifications), 1)) : createCommentVNode("", true)];
						}),
						_: 2
					}, _parent));
				});
				_push(`<!--]--></div>`);
			});
			_push(`<!--]--></div></nav>`);
		};
	}
});
// src/components/CustomerNavigation.vue
var _sfc_setup$14 = CustomerNavigation_vue_vue_type_script_setup_true_lang_default.setup;
CustomerNavigation_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/CustomerNavigation.vue");
	return _sfc_setup$14 ? _sfc_setup$14(props, ctx) : void 0;
};
var CustomerNavigation_default = /*#__PURE__*/ _plugin_vue_export_helper_default(CustomerNavigation_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-58d50e9c"]]);
// src/components/GameArtCredits.vue?vue&type=script&setup=true&lang.ts
var GameArtCredits_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "GameArtCredits",
	__ssrInlineRender: true,
	setup(__props) {
		const { locale } = useI18n();
		return (_ctx, _push, _parent, _attrs) => {
			if (unref(hasLocalGameArt)()) _push(`<a${ssrRenderAttrs(mergeProps({
				href: unref(localGameArtCredits),
				target: "_blank",
				rel: "noopener"
			}, _attrs))}>${ssrInterpolate(unref(locale) === "th" ? "ที่มาและสิทธิ์ภาพเกม" : "Game art credits")}</a>`);
			else _push(`<!---->`);
		};
	}
});
// src/components/GameArtCredits.vue
var _sfc_setup$13 = GameArtCredits_vue_vue_type_script_setup_true_lang_default.setup;
GameArtCredits_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/GameArtCredits.vue");
	return _sfc_setup$13 ? _sfc_setup$13(props, ctx) : void 0;
};
var GameArtCredits_default = GameArtCredits_vue_vue_type_script_setup_true_lang_default;
// node_modules/.pnpm/@radix-icons+vue@1.0.0_vue@3.5.47_typescript@5.9.3_/node_modules/@radix-icons/vue/esm/CheckCircledIcon.js
function render$6(_ctx, _cache) {
	return openBlock(), createElementBlock("svg", {
		width: "15",
		height: "15",
		viewBox: "0 0 15 15",
		fill: "none",
		xmlns: "http://www.w3.org/2000/svg"
	}, [createElementVNode("path", {
		"fill-rule": "evenodd",
		"clip-rule": "evenodd",
		d: "M7.49991 0.877045C3.84222 0.877045 0.877075 3.84219 0.877075 7.49988C0.877075 11.1575 3.84222 14.1227 7.49991 14.1227C11.1576 14.1227 14.1227 11.1575 14.1227 7.49988C14.1227 3.84219 11.1576 0.877045 7.49991 0.877045ZM1.82708 7.49988C1.82708 4.36686 4.36689 1.82704 7.49991 1.82704C10.6329 1.82704 13.1727 4.36686 13.1727 7.49988C13.1727 10.6329 10.6329 13.1727 7.49991 13.1727C4.36689 13.1727 1.82708 10.6329 1.82708 7.49988ZM10.1589 5.53774C10.3178 5.31191 10.2636 5.00001 10.0378 4.84109C9.81194 4.68217 9.50004 4.73642 9.34112 4.96225L6.51977 8.97154L5.35681 7.78706C5.16334 7.59002 4.84677 7.58711 4.64973 7.78058C4.45268 7.97404 4.44978 8.29061 4.64325 8.48765L6.22658 10.1003C6.33054 10.2062 6.47617 10.2604 6.62407 10.2483C6.77197 10.2363 6.90686 10.1591 6.99226 10.0377L10.1589 5.53774Z",
		fill: "currentColor"
	})]);
}
// node_modules/.pnpm/@radix-icons+vue@1.0.0_vue@3.5.47_typescript@5.9.3_/node_modules/@radix-icons/vue/esm/Cross2Icon.js
function render$5(_ctx, _cache) {
	return openBlock(), createElementBlock("svg", {
		width: "15",
		height: "15",
		viewBox: "0 0 15 15",
		fill: "none",
		xmlns: "http://www.w3.org/2000/svg"
	}, [createElementVNode("path", {
		"fill-rule": "evenodd",
		"clip-rule": "evenodd",
		d: "M11.7816 4.03157C12.0062 3.80702 12.0062 3.44295 11.7816 3.2184C11.5571 2.99385 11.193 2.99385 10.9685 3.2184L7.50005 6.68682L4.03164 3.2184C3.80708 2.99385 3.44301 2.99385 3.21846 3.2184C2.99391 3.44295 2.99391 3.80702 3.21846 4.03157L6.68688 7.49999L3.21846 10.9684C2.99391 11.193 2.99391 11.557 3.21846 11.7816C3.44301 12.0061 3.80708 12.0061 4.03164 11.7816L7.50005 8.31316L10.9685 11.7816C11.193 12.0061 11.5571 12.0061 11.7816 11.7816C12.0062 11.557 12.0062 11.193 11.7816 10.9684L8.31322 7.49999L11.7816 4.03157Z",
		fill: "currentColor"
	})]);
}
// node_modules/.pnpm/@radix-icons+vue@1.0.0_vue@3.5.47_typescript@5.9.3_/node_modules/@radix-icons/vue/esm/CrossCircledIcon.js
function render$4(_ctx, _cache) {
	return openBlock(), createElementBlock("svg", {
		width: "15",
		height: "15",
		viewBox: "0 0 15 15",
		fill: "none",
		xmlns: "http://www.w3.org/2000/svg"
	}, [createElementVNode("path", {
		"fill-rule": "evenodd",
		"clip-rule": "evenodd",
		d: "M0.877075 7.49988C0.877075 3.84219 3.84222 0.877045 7.49991 0.877045C11.1576 0.877045 14.1227 3.84219 14.1227 7.49988C14.1227 11.1575 11.1576 14.1227 7.49991 14.1227C3.84222 14.1227 0.877075 11.1575 0.877075 7.49988ZM7.49991 1.82704C4.36689 1.82704 1.82708 4.36686 1.82708 7.49988C1.82708 10.6329 4.36689 13.1727 7.49991 13.1727C10.6329 13.1727 13.1727 10.6329 13.1727 7.49988C13.1727 4.36686 10.6329 1.82704 7.49991 1.82704ZM9.85358 5.14644C10.0488 5.3417 10.0488 5.65829 9.85358 5.85355L8.20713 7.49999L9.85358 9.14644C10.0488 9.3417 10.0488 9.65829 9.85358 9.85355C9.65832 10.0488 9.34173 10.0488 9.14647 9.85355L7.50002 8.2071L5.85358 9.85355C5.65832 10.0488 5.34173 10.0488 5.14647 9.85355C4.95121 9.65829 4.95121 9.3417 5.14647 9.14644L6.79292 7.49999L5.14647 5.85355C4.95121 5.65829 4.95121 5.3417 5.14647 5.14644C5.34173 4.95118 5.65832 4.95118 5.85358 5.14644L7.50002 6.79289L9.14647 5.14644C9.34173 4.95118 9.65832 4.95118 9.85358 5.14644Z",
		fill: "currentColor"
	})]);
}
// node_modules/.pnpm/@radix-icons+vue@1.0.0_vue@3.5.47_typescript@5.9.3_/node_modules/@radix-icons/vue/esm/ExclamationTriangleIcon.js
function render$3(_ctx, _cache) {
	return openBlock(), createElementBlock("svg", {
		width: "15",
		height: "15",
		viewBox: "0 0 15 15",
		fill: "none",
		xmlns: "http://www.w3.org/2000/svg"
	}, [createElementVNode("path", {
		"fill-rule": "evenodd",
		"clip-rule": "evenodd",
		d: "M8.4449 0.608765C8.0183 -0.107015 6.9817 -0.107015 6.55509 0.608766L0.161178 11.3368C-0.275824 12.07 0.252503 13 1.10608 13H13.8939C14.7475 13 15.2758 12.07 14.8388 11.3368L8.4449 0.608765ZM7.4141 1.12073C7.45288 1.05566 7.54712 1.05566 7.5859 1.12073L13.9798 11.8488C14.0196 11.9154 13.9715 12 13.8939 12H1.10608C1.02849 12 0.980454 11.9154 1.02018 11.8488L7.4141 1.12073ZM6.8269 4.48611C6.81221 4.10423 7.11783 3.78663 7.5 3.78663C7.88217 3.78663 8.18778 4.10423 8.1731 4.48612L8.01921 8.48701C8.00848 8.766 7.7792 8.98664 7.5 8.98664C7.2208 8.98664 6.99151 8.766 6.98078 8.48701L6.8269 4.48611ZM8.24989 10.476C8.24989 10.8902 7.9141 11.226 7.49989 11.226C7.08567 11.226 6.74989 10.8902 6.74989 10.476C6.74989 10.0618 7.08567 9.72599 7.49989 9.72599C7.9141 9.72599 8.24989 10.0618 8.24989 10.476Z",
		fill: "currentColor"
	})]);
}
// node_modules/.pnpm/@radix-icons+vue@1.0.0_vue@3.5.47_typescript@5.9.3_/node_modules/@radix-icons/vue/esm/InfoCircledIcon.js
function render$2(_ctx, _cache) {
	return openBlock(), createElementBlock("svg", {
		width: "15",
		height: "15",
		viewBox: "0 0 15 15",
		fill: "none",
		xmlns: "http://www.w3.org/2000/svg"
	}, [createElementVNode("path", {
		"fill-rule": "evenodd",
		"clip-rule": "evenodd",
		d: "M7.49991 0.876892C3.84222 0.876892 0.877075 3.84204 0.877075 7.49972C0.877075 11.1574 3.84222 14.1226 7.49991 14.1226C11.1576 14.1226 14.1227 11.1574 14.1227 7.49972C14.1227 3.84204 11.1576 0.876892 7.49991 0.876892ZM1.82707 7.49972C1.82707 4.36671 4.36689 1.82689 7.49991 1.82689C10.6329 1.82689 13.1727 4.36671 13.1727 7.49972C13.1727 10.6327 10.6329 13.1726 7.49991 13.1726C4.36689 13.1726 1.82707 10.6327 1.82707 7.49972ZM8.24992 4.49999C8.24992 4.9142 7.91413 5.24999 7.49992 5.24999C7.08571 5.24999 6.74992 4.9142 6.74992 4.49999C6.74992 4.08577 7.08571 3.74999 7.49992 3.74999C7.91413 3.74999 8.24992 4.08577 8.24992 4.49999ZM6.00003 5.99999H6.50003H7.50003C7.77618 5.99999 8.00003 6.22384 8.00003 6.49999V9.99999H8.50003H9.00003V11H8.50003H7.50003H6.50003H6.00003V9.99999H6.50003H7.00003V6.99999H6.50003H6.00003V5.99999Z",
		fill: "currentColor"
	})]);
}
// node_modules/.pnpm/@radix-icons+vue@1.0.0_vue@3.5.47_typescript@5.9.3_/node_modules/@radix-icons/vue/esm/ReloadIcon.js
function render$1(_ctx, _cache) {
	return openBlock(), createElementBlock("svg", {
		width: "15",
		height: "15",
		viewBox: "0 0 15 15",
		fill: "none",
		xmlns: "http://www.w3.org/2000/svg"
	}, [createElementVNode("path", {
		"fill-rule": "evenodd",
		"clip-rule": "evenodd",
		d: "M1.84998 7.49998C1.84998 4.66458 4.05979 1.84998 7.49998 1.84998C10.2783 1.84998 11.6515 3.9064 12.2367 5H10.5C10.2239 5 10 5.22386 10 5.5C10 5.77614 10.2239 6 10.5 6H13.5C13.7761 6 14 5.77614 14 5.5V2.5C14 2.22386 13.7761 2 13.5 2C13.2239 2 13 2.22386 13 2.5V4.31318C12.2955 3.07126 10.6659 0.849976 7.49998 0.849976C3.43716 0.849976 0.849976 4.18537 0.849976 7.49998C0.849976 10.8146 3.43716 14.15 7.49998 14.15C9.44382 14.15 11.0622 13.3808 12.2145 12.2084C12.8315 11.5806 13.3133 10.839 13.6418 10.0407C13.7469 9.78536 13.6251 9.49315 13.3698 9.38806C13.1144 9.28296 12.8222 9.40478 12.7171 9.66014C12.4363 10.3425 12.0251 10.9745 11.5013 11.5074C10.5295 12.4963 9.16504 13.15 7.49998 13.15C4.05979 13.15 1.84998 10.3354 1.84998 7.49998Z",
		fill: "currentColor"
	})]);
}
// src/lib/utils.ts
function cn$1(...inputs) {
	return twMerge(clsx(inputs));
}
// node_modules/.pnpm/vue-sonner@2.0.9/node_modules/vue-sonner/lib/index.js
var toastsCounter = 1;
var Observer = class {
	subscribers;
	toasts;
	dismissedToasts;
	constructor() {
		this.subscribers = [];
		this.toasts = [];
		this.dismissedToasts = /* @__PURE__ */ new Set();
	}
	subscribe = (subscriber) => {
		this.subscribers.push(subscriber);
		return () => {
			const index = this.subscribers.indexOf(subscriber);
			this.subscribers.splice(index, 1);
		};
	};
	publish = (data) => {
		this.subscribers.forEach((subscriber) => subscriber(data));
	};
	addToast = (data) => {
		this.publish(data);
		this.toasts = [...this.toasts, data];
	};
	create = (data) => {
		const { message, ...rest } = data;
		const id = typeof data.id === "number" || data.id && data.id?.length > 0 ? data.id : toastsCounter++;
		const alreadyExists = this.toasts.find((toast$1) => {
			return toast$1.id === id;
		});
		const dismissible = data.dismissible === void 0 ? true : data.dismissible;
		if (this.dismissedToasts.has(id)) this.dismissedToasts.delete(id);
		if (alreadyExists) this.toasts = this.toasts.map((toast$1) => {
			if (toast$1.id === id) {
				this.publish({
					...toast$1,
					...data,
					id,
					title: message
				});
				return {
					...toast$1,
					...data,
					id,
					dismissible,
					title: message
				};
			}
			return toast$1;
		});
		else this.addToast({
			title: message,
			...rest,
			dismissible,
			id
		});
		return id;
	};
	dismiss = (id) => {
		if (id) {
			this.dismissedToasts.add(id);
			requestAnimationFrame(() => this.subscribers.forEach((subscriber) => subscriber({
				id,
				dismiss: true
			})));
		} else this.toasts.forEach((toast$1) => {
			this.subscribers.forEach((subscriber) => subscriber({
				id: toast$1.id,
				dismiss: true
			}));
		});
		return id;
	};
	message = (message, data) => {
		return this.create({
			...data,
			message,
			type: "default"
		});
	};
	error = (message, data) => {
		return this.create({
			...data,
			type: "error",
			message
		});
	};
	success = (message, data) => {
		return this.create({
			...data,
			type: "success",
			message
		});
	};
	info = (message, data) => {
		return this.create({
			...data,
			type: "info",
			message
		});
	};
	warning = (message, data) => {
		return this.create({
			...data,
			type: "warning",
			message
		});
	};
	loading = (message, data) => {
		return this.create({
			...data,
			type: "loading",
			message
		});
	};
	promise = (promise, data) => {
		if (!data) return;
		let id;
		if (data.loading !== void 0) id = this.create({
			...data,
			promise,
			type: "loading",
			message: data.loading,
			description: typeof data.description !== "function" ? data.description : void 0
		});
		const p = Promise.resolve(promise instanceof Function ? promise() : promise);
		let shouldDismiss = id !== void 0;
		let result;
		const originalPromise = p.then(async (response) => {
			result = ["resolve", response];
			if (isVNode$1(response)) {
				shouldDismiss = false;
				this.create({
					id,
					type: "default",
					message: response
				});
			} else if (isHttpResponse(response) && !response.ok) {
				shouldDismiss = false;
				const promiseData = typeof data.error === "function" ? await data.error(`HTTP error! status: ${response.status}`) : data.error;
				const description = typeof data.description === "function" ? await data.description(`HTTP error! status: ${response.status}`) : data.description;
				const toastSettings = typeof promiseData === "object" && !isVNode$1(promiseData) ? promiseData : {
					message: promiseData || "",
					id: id || ""
				};
				this.create({
					id,
					type: "error",
					description,
					...toastSettings
				});
			} else if (response instanceof Error) {
				shouldDismiss = false;
				const promiseData = typeof data.error === "function" ? await data.error(response) : data.error;
				const description = typeof data.description === "function" ? await data.description(response) : data.description;
				const toastSettings = typeof promiseData === "object" && !isVNode$1(promiseData) ? promiseData : {
					message: promiseData || "",
					id: id || ""
				};
				this.create({
					id,
					type: "error",
					description,
					...toastSettings
				});
			} else if (data.success !== void 0) {
				shouldDismiss = false;
				const promiseData = typeof data.success === "function" ? await data.success(response) : data.success;
				const description = typeof data.description === "function" ? await data.description(response) : data.description;
				const toastSettings = typeof promiseData === "object" && !isVNode$1(promiseData) ? promiseData : {
					message: promiseData || "",
					id: id || ""
				};
				this.create({
					id,
					type: "success",
					description,
					...toastSettings
				});
			}
		}).catch(async (error) => {
			result = ["reject", error];
			if (data.error !== void 0) {
				shouldDismiss = false;
				const promiseData = typeof data.error === "function" ? await data.error(error) : data.error;
				const description = typeof data.description === "function" ? await data.description(error) : data.description;
				const toastSettings = typeof promiseData === "object" && !isVNode$1(promiseData) ? promiseData : {
					message: promiseData || "",
					id: id || ""
				};
				this.create({
					id,
					type: "error",
					description,
					...toastSettings
				});
			}
		}).finally(() => {
			if (shouldDismiss) {
				this.dismiss(id);
				id = void 0;
			}
			data.finally?.();
		});
		const unwrap = () => new Promise((resolve, reject) => originalPromise.then(() => result[0] === "reject" ? reject(result[1]) : resolve(result[1])).catch(reject));
		if (typeof id !== "string" && typeof id !== "number") return { unwrap };
		else return Object.assign(id, { unwrap });
	};
	custom = (component, data) => {
		const id = data?.id || toastsCounter++;
		const alreadyExists = this.toasts.find((toast$1) => {
			return toast$1.id === id;
		});
		const dismissible = data?.dismissible === void 0 ? true : data.dismissible;
		if (this.dismissedToasts.has(id)) this.dismissedToasts.delete(id);
		if (alreadyExists) this.toasts = this.toasts.map((toast$1) => {
			if (toast$1.id === id) {
				this.publish({
					...toast$1,
					component,
					dismissible,
					id,
					...data
				});
				return {
					...toast$1,
					component,
					dismissible,
					id,
					...data
				};
			}
			return toast$1;
		});
		else this.addToast({
			component,
			dismissible,
			id,
			...data
		});
		return id;
	};
	getActiveToasts = () => {
		return this.toasts.filter((toast$1) => !this.dismissedToasts.has(toast$1.id));
	};
};
var ToastState = new Observer();
function toastFunction(message, data) {
	const id = data?.id || toastsCounter++;
	ToastState.create({
		message,
		id,
		type: "default",
		...data
	});
	return id;
}
var isHttpResponse = (data) => {
	return data && typeof data === "object" && "ok" in data && typeof data.ok === "boolean" && "status" in data && typeof data.status === "number";
};
var basicToast = toastFunction;
var getHistory = () => ToastState.toasts;
var getToasts = () => ToastState.getActiveToasts();
Object.assign(basicToast, {
	success: ToastState.success,
	info: ToastState.info,
	warning: ToastState.warning,
	error: ToastState.error,
	custom: ToastState.custom,
	message: ToastState.message,
	promise: ToastState.promise,
	dismiss: ToastState.dismiss,
	loading: ToastState.loading
}, {
	getHistory,
	getToasts
});
function isAction(action) {
	return action.label !== void 0;
}
var VISIBLE_TOASTS_AMOUNT = 3;
var VIEWPORT_OFFSET = "24px";
var MOBILE_VIEWPORT_OFFSET = "16px";
var TOAST_LIFETIME = 4e3;
var TOAST_WIDTH = 356;
var GAP = 14;
var SWIPE_THRESHOLD = 45;
var TIME_BEFORE_UNMOUNT = 200;
function useIsDocumentHidden() {
	const isDocumentHidden = ref(false);
	watchEffect(() => {
		const callback = () => {
			isDocumentHidden.value = document.hidden;
		};
		document.addEventListener("visibilitychange", callback);
		return () => window.removeEventListener("visibilitychange", callback);
	});
	return { isDocumentHidden };
}
function cn(...classes) {
	return classes.filter(Boolean).join(" ");
}
function getDefaultSwipeDirections(position) {
	const [y, x] = position.split("-");
	const directions = [];
	if (y) directions.push(y);
	if (x) directions.push(x);
	return directions;
}
function assignOffset(defaultOffset, mobileOffset) {
	const styles = {};
	[defaultOffset, mobileOffset].forEach((offset, index) => {
		const isMobile = index === 1;
		const prefix = isMobile ? "--mobile-offset" : "--offset";
		const defaultValue = isMobile ? MOBILE_VIEWPORT_OFFSET : VIEWPORT_OFFSET;
		function assignAll(offset$1) {
			[
				"top",
				"right",
				"bottom",
				"left"
			].forEach((key) => {
				styles[`${prefix}-${key}`] = typeof offset$1 === "number" ? `${offset$1}px` : offset$1;
			});
		}
		if (typeof offset === "number" || typeof offset === "string") assignAll(offset);
		else if (typeof offset === "object") [
			"top",
			"right",
			"bottom",
			"left"
		].forEach((key) => {
			if (offset[key] === void 0) styles[`${prefix}-${key}`] = defaultValue;
			else styles[`${prefix}-${key}`] = typeof offset[key] === "number" ? `${offset[key]}px` : offset[key];
		});
		else assignAll(defaultValue);
	});
	return styles;
}
var _hoisted_1$7 = [
	"data-rich-colors",
	"data-styled",
	"data-mounted",
	"data-promise",
	"data-swiped",
	"data-removed",
	"data-visible",
	"data-y-position",
	"data-x-position",
	"data-index",
	"data-front",
	"data-swiping",
	"data-dismissible",
	"data-type",
	"data-invert",
	"data-swipe-out",
	"data-swipe-direction",
	"data-expanded",
	"data-testid"
];
var _hoisted_2$2 = [
	"aria-label",
	"data-disabled",
	"data-close-button-position"
];
var Toast_default = /* @__PURE__ */ defineComponent({
	__name: "Toast",
	props: {
		toast: {},
		toasts: {},
		index: {},
		swipeDirections: {},
		expanded: { type: Boolean },
		invert: { type: Boolean },
		heights: {},
		gap: {},
		position: {},
		closeButtonPosition: {},
		visibleToasts: {},
		expandByDefault: { type: Boolean },
		closeButton: { type: Boolean },
		interacting: { type: Boolean },
		style: {},
		cancelButtonStyle: {},
		actionButtonStyle: {},
		duration: {},
		class: {},
		unstyled: { type: Boolean },
		descriptionClass: {},
		loadingIcon: {},
		classes: {},
		icons: {},
		closeButtonAriaLabel: {},
		defaultRichColors: { type: Boolean }
	},
	emits: [
		"update:heights",
		"update:height",
		"removeToast"
	],
	setup(__props, { emit: __emit }) {
		const props = __props;
		const emit = __emit;
		const swipeDirection = ref(null);
		const swipeOutDirection = ref(null);
		const mounted = ref(false);
		const removed = ref(false);
		const swiping = ref(false);
		const swipeOut = ref(false);
		const swiped = ref(false);
		const offsetBeforeRemove = ref(0);
		const initialHeight = ref(0);
		const remainingTime = ref(props.toast.duration || props.duration || TOAST_LIFETIME);
		const dragStartTime = ref(null);
		const toastRef = ref(null);
		const isFront = computed(() => props.index === 0);
		const isVisible = computed(() => props.index + 1 <= props.visibleToasts);
		const toastType = computed(() => props.toast.type);
		const dismissible = computed(() => props.toast.dismissible !== false);
		const toastClass = computed(() => props.toast.class || "");
		const toastDescriptionClass = computed(() => props.descriptionClass || "");
		const heightIndex = computed(() => {
			const currentPosition = props.toast.position || props.position;
			const index = props.heights.filter((h) => h.position === currentPosition).findIndex((height) => height.toastId === props.toast.id);
			return index >= 0 ? index : 0;
		});
		const toastsHeightBefore = computed(() => {
			const currentPosition = props.toast.position || props.position;
			return props.heights.filter((h) => h.position === currentPosition).reduce((prev, curr, reducerIndex) => {
				if (reducerIndex >= heightIndex.value) return prev;
				return prev + curr.height;
			}, 0);
		});
		const offset = computed(() => heightIndex.value * props.gap + toastsHeightBefore.value || 0);
		const closeButton = computed(() => props.toast.closeButton ?? props.closeButton);
		const duration = computed(() => props.toast.duration || props.duration || TOAST_LIFETIME);
		const closeTimerStartTimeRef = ref(0);
		const lastCloseTimerStartTimeRef = ref(0);
		const pointerStartRef = ref(null);
		const coords = computed(() => props.position.split("-"));
		const y = computed(() => coords.value[0]);
		const x = computed(() => coords.value[1]);
		const isStringOfTitle = computed(() => typeof props.toast.title !== "string");
		const isStringOfDescription = computed(() => typeof props.toast.description !== "string");
		const { isDocumentHidden } = useIsDocumentHidden();
		const disabled = computed(() => toastType.value && toastType.value === "loading");
		onMounted(() => {
			mounted.value = true;
			remainingTime.value = duration.value;
		});
		watchEffect(async () => {
			if (!mounted.value || !toastRef.value) return;
			await nextTick();
			const toastNode = toastRef.value;
			const originalHeight = toastNode.style.height;
			toastNode.style.height = "auto";
			const newHeight = toastNode.getBoundingClientRect().height;
			toastNode.style.height = originalHeight;
			initialHeight.value = newHeight;
			emit("update:height", {
				toastId: props.toast.id,
				height: newHeight,
				position: props.toast.position || props.position
			});
		});
		function deleteToast() {
			removed.value = true;
			offsetBeforeRemove.value = offset.value;
			setTimeout(() => {
				emit("removeToast", props.toast);
			}, TIME_BEFORE_UNMOUNT);
		}
		function handleCloseToast() {
			if (disabled.value || !dismissible.value) return {};
			deleteToast();
			props.toast.onDismiss?.(props.toast);
		}
		function onPointerDown(event) {
			if (event.button === 2) return;
			if (disabled.value || !dismissible.value) return;
			dragStartTime.value = /* @__PURE__ */ new Date();
			offsetBeforeRemove.value = offset.value;
			event.target.setPointerCapture(event.pointerId);
			if (event.target.tagName === "BUTTON") return;
			swiping.value = true;
			pointerStartRef.value = {
				x: event.clientX,
				y: event.clientY
			};
		}
		function onPointerUp() {
			if (swipeOut.value || !dismissible.value) return;
			pointerStartRef.value = null;
			const swipeAmountX = Number(toastRef.value?.style.getPropertyValue("--swipe-amount-x").replace("px", "") || 0);
			const swipeAmountY = Number(toastRef.value?.style.getPropertyValue("--swipe-amount-y").replace("px", "") || 0);
			const timeTaken = (/* @__PURE__ */ new Date()).getTime() - (dragStartTime.value?.getTime() || 0);
			const swipeAmount = swipeDirection.value === "x" ? swipeAmountX : swipeAmountY;
			const velocity = Math.abs(swipeAmount) / timeTaken;
			if (Math.abs(swipeAmount) >= SWIPE_THRESHOLD || velocity > .11) {
				offsetBeforeRemove.value = offset.value;
				props.toast.onDismiss?.(props.toast);
				if (swipeDirection.value === "x") swipeOutDirection.value = swipeAmountX > 0 ? "right" : "left";
				else swipeOutDirection.value = swipeAmountY > 0 ? "down" : "up";
				deleteToast();
				swipeOut.value = true;
				return;
			} else {
				toastRef.value?.style.setProperty("--swipe-amount-x", `0px`);
				toastRef.value?.style.setProperty("--swipe-amount-y", `0px`);
			}
			swiped.value = false;
			swiping.value = false;
			swipeDirection.value = null;
		}
		function onPointerMove(event) {
			if (!pointerStartRef.value || !dismissible.value) return;
			if (window?.getSelection()?.toString()?.length ?? false) return;
			const yDelta = event.clientY - pointerStartRef.value.y;
			const xDelta = event.clientX - pointerStartRef.value.x;
			const swipeDirections = props.swipeDirections ?? getDefaultSwipeDirections(props.position);
			if (!swipeDirection.value && (Math.abs(xDelta) > 1 || Math.abs(yDelta) > 1)) swipeDirection.value = Math.abs(xDelta) > Math.abs(yDelta) ? "x" : "y";
			let swipeAmount = {
				x: 0,
				y: 0
			};
			const getDampening = (delta) => {
				return 1 / (1.5 + Math.abs(delta) / 20);
			};
			if (swipeDirection.value === "y") {
				if (swipeDirections.includes("top") || swipeDirections.includes("bottom")) if (swipeDirections.includes("top") && yDelta < 0 || swipeDirections.includes("bottom") && yDelta > 0) swipeAmount.y = yDelta;
				else {
					const dampenedDelta = yDelta * getDampening(yDelta);
					swipeAmount.y = Math.abs(dampenedDelta) < Math.abs(yDelta) ? dampenedDelta : yDelta;
				}
			} else if (swipeDirection.value === "x") {
				if (swipeDirections.includes("left") || swipeDirections.includes("right")) if (swipeDirections.includes("left") && xDelta < 0 || swipeDirections.includes("right") && xDelta > 0) swipeAmount.x = xDelta;
				else {
					const dampenedDelta = xDelta * getDampening(xDelta);
					swipeAmount.x = Math.abs(dampenedDelta) < Math.abs(xDelta) ? dampenedDelta : xDelta;
				}
			}
			if (Math.abs(swipeAmount.x) > 0 || Math.abs(swipeAmount.y) > 0) swiped.value = true;
			toastRef.value?.style.setProperty("--swipe-amount-x", `${swipeAmount.x}px`);
			toastRef.value?.style.setProperty("--swipe-amount-y", `${swipeAmount.y}px`);
		}
		onMounted(() => {
			mounted.value = true;
			if (!toastRef.value) return;
			const height = toastRef.value.getBoundingClientRect().height;
			initialHeight.value = height;
			const newHeights = [{
				toastId: props.toast.id,
				height,
				position: props.toast.position
			}, ...props.heights];
			emit("update:heights", newHeights);
		});
		onBeforeUnmount(() => {
			if (toastRef.value) emit("removeToast", props.toast);
		});
		watchEffect((onInvalidate) => {
			if (props.toast.promise && toastType.value === "loading" || props.toast.duration === 1e400 || props.toast.type === "loading") return;
			let timeoutId;
			const pauseTimer = () => {
				if (lastCloseTimerStartTimeRef.value < closeTimerStartTimeRef.value) {
					const elapsedTime = (/* @__PURE__ */ new Date()).getTime() - closeTimerStartTimeRef.value;
					remainingTime.value = remainingTime.value - elapsedTime;
				}
				lastCloseTimerStartTimeRef.value = (/* @__PURE__ */ new Date()).getTime();
			};
			const startTimer = () => {
				if (remainingTime.value === 1e400) return;
				closeTimerStartTimeRef.value = (/* @__PURE__ */ new Date()).getTime();
				timeoutId = setTimeout(() => {
					props.toast.onAutoClose?.(props.toast);
					deleteToast();
				}, remainingTime.value);
			};
			if (props.expanded || props.interacting || isDocumentHidden.value) pauseTimer();
			else startTimer();
			onInvalidate(() => {
				clearTimeout(timeoutId);
			});
		});
		watch(() => props.toast.delete, (value) => {
			if (value !== void 0 && value) {
				deleteToast();
				props.toast.onDismiss?.(props.toast);
			}
		}, { deep: true });
		function handleDragEnd() {
			swiping.value = false;
			swipeDirection.value = null;
			pointerStartRef.value = null;
		}
		return (_ctx, _cache) => {
			return openBlock(), createElementBlock("li", {
				tabindex: "0",
				ref_key: "toastRef",
				ref: toastRef,
				class: normalizeClass(unref(cn)(props.class, toastClass.value, _ctx.classes?.toast, _ctx.toast.classes?.toast, _ctx.classes?.[toastType.value], _ctx.toast?.classes?.[toastType.value])),
				"data-sonner-toast": "",
				"data-rich-colors": _ctx.toast.richColors ?? _ctx.defaultRichColors,
				"data-styled": !Boolean(_ctx.toast.component || _ctx.toast?.unstyled || _ctx.unstyled),
				"data-mounted": mounted.value,
				"data-promise": Boolean(_ctx.toast.promise),
				"data-swiped": swiped.value,
				"data-removed": removed.value,
				"data-visible": isVisible.value,
				"data-y-position": y.value,
				"data-x-position": x.value,
				"data-index": _ctx.index,
				"data-front": isFront.value,
				"data-swiping": swiping.value,
				"data-dismissible": dismissible.value,
				"data-type": toastType.value,
				"data-invert": _ctx.toast.invert || _ctx.invert,
				"data-swipe-out": swipeOut.value,
				"data-swipe-direction": swipeOutDirection.value,
				"data-expanded": Boolean(_ctx.expanded || _ctx.expandByDefault && mounted.value),
				"data-testid": _ctx.toast.testId,
				style: normalizeStyle({
					"--index": _ctx.index,
					"--toasts-before": _ctx.index,
					"--z-index": _ctx.toasts.length - _ctx.index,
					"--offset": `${removed.value ? offsetBeforeRemove.value : offset.value}px`,
					"--initial-height": _ctx.expandByDefault ? "auto" : `${initialHeight.value}px`,
					..._ctx.style,
					...props.toast.style
				}),
				onDragend: handleDragEnd,
				onPointerdown: onPointerDown,
				onPointerup: onPointerUp,
				onPointermove: onPointerMove
			}, [closeButton.value && !_ctx.toast.component && toastType.value !== "loading" ? (openBlock(), createElementBlock("button", {
				key: 0,
				"aria-label": _ctx.closeButtonAriaLabel || "Close toast",
				"data-disabled": disabled.value,
				"data-close-button": "true",
				"data-close-button-position": _ctx.closeButtonPosition,
				class: normalizeClass(unref(cn)(_ctx.classes?.closeButton, _ctx.toast?.classes?.closeButton)),
				onClick: handleCloseToast
			}, [_ctx.icons?.close ? (openBlock(), createBlock(resolveDynamicComponent(_ctx.icons?.close), { key: 0 })) : renderSlot(_ctx.$slots, "close-icon", { key: 1 })], 10, _hoisted_2$2)) : createCommentVNode("v-if", true), _ctx.toast.component ? (openBlock(), createBlock(resolveDynamicComponent(_ctx.toast.component), mergeProps({ key: 1 }, _ctx.toast.componentProps, {
				onCloseToast: handleCloseToast,
				isPaused: _ctx.$props.expanded || _ctx.$props.interacting || unref(isDocumentHidden)
			}), null, 16, ["isPaused"])) : (openBlock(), createElementBlock(Fragment, { key: 2 }, [
				toastType.value !== "default" || _ctx.toast.icon || _ctx.toast.promise ? (openBlock(), createElementBlock("div", {
					key: 0,
					"data-icon": "",
					class: normalizeClass(unref(cn)(_ctx.classes?.icon, _ctx.toast?.classes?.icon))
				}, [_ctx.toast.icon ? (openBlock(), createBlock(resolveDynamicComponent(_ctx.toast.icon), { key: 0 })) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [toastType.value === "loading" ? renderSlot(_ctx.$slots, "loading-icon", { key: 0 }) : toastType.value === "success" ? renderSlot(_ctx.$slots, "success-icon", { key: 1 }) : toastType.value === "error" ? renderSlot(_ctx.$slots, "error-icon", { key: 2 }) : toastType.value === "warning" ? renderSlot(_ctx.$slots, "warning-icon", { key: 3 }) : toastType.value === "info" ? renderSlot(_ctx.$slots, "info-icon", { key: 4 }) : createCommentVNode("v-if", true)], 64))], 2)) : createCommentVNode("v-if", true),
				createElementVNode("div", {
					"data-content": "",
					class: normalizeClass(unref(cn)(_ctx.classes?.content, _ctx.toast?.classes?.content))
				}, [createElementVNode("div", {
					"data-title": "",
					class: normalizeClass(unref(cn)(_ctx.classes?.title, _ctx.toast.classes?.title))
				}, [isStringOfTitle.value ? (openBlock(), createBlock(resolveDynamicComponent(_ctx.toast.title), normalizeProps(mergeProps({ key: 0 }, _ctx.toast.componentProps)), null, 16)) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [createTextVNode(toDisplayString$1(_ctx.toast.title), 1)], 64))], 2), _ctx.toast.description ? (openBlock(), createElementBlock("div", {
					key: 0,
					"data-description": "",
					class: normalizeClass(unref(cn)(_ctx.descriptionClass, toastDescriptionClass.value, _ctx.classes?.description, _ctx.toast.classes?.description))
				}, [isStringOfDescription.value ? (openBlock(), createBlock(resolveDynamicComponent(_ctx.toast.description), normalizeProps(mergeProps({ key: 0 }, _ctx.toast.componentProps)), null, 16)) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [createTextVNode(toDisplayString$1(_ctx.toast.description), 1)], 64))], 2)) : createCommentVNode("v-if", true)], 2),
				_ctx.toast.cancel ? (openBlock(), createElementBlock("button", {
					key: 1,
					style: normalizeStyle(_ctx.toast.cancelButtonStyle || _ctx.cancelButtonStyle),
					class: normalizeClass(unref(cn)(_ctx.classes?.cancelButton, _ctx.toast.classes?.cancelButton)),
					"data-button": "",
					"data-cancel": "",
					onClick: _cache[0] || (_cache[0] = (event) => {
						if (!unref(isAction)(_ctx.toast.cancel)) return;
						if (!dismissible.value) return;
						_ctx.toast.cancel.onClick?.(event);
						deleteToast();
					})
				}, toDisplayString$1(unref(isAction)(_ctx.toast.cancel) ? _ctx.toast.cancel?.label : _ctx.toast.cancel), 7)) : createCommentVNode("v-if", true),
				_ctx.toast.action ? (openBlock(), createElementBlock("button", {
					key: 2,
					style: normalizeStyle(_ctx.toast.actionButtonStyle || _ctx.actionButtonStyle),
					class: normalizeClass(unref(cn)(_ctx.classes?.actionButton, _ctx.toast.classes?.actionButton)),
					"data-button": "",
					"data-action": "",
					onClick: _cache[1] || (_cache[1] = (event) => {
						if (!unref(isAction)(_ctx.toast.action)) return;
						_ctx.toast.action.onClick?.(event);
						if (event.defaultPrevented) return;
						deleteToast();
					})
				}, toDisplayString$1(unref(isAction)(_ctx.toast.action) ? _ctx.toast.action?.label : _ctx.toast.action), 7)) : createCommentVNode("v-if", true)
			], 64))], 46, _hoisted_1$7);
		};
	}
});
var export_helper_default = (sfc, props) => {
	const target = sfc.__vccOpts || sfc;
	for (const [key, val] of props) target[key] = val;
	return target;
};
var _sfc_main$4 = {};
var _hoisted_1$6 = {
	xmlns: "http://www.w3.org/2000/svg",
	width: "12",
	height: "12",
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	"stoke-width": "1.5",
	"stroke-linecap": "round",
	"stroke-linejoin": "round"
};
function _sfc_render$4(_ctx, _cache) {
	return openBlock(), createElementBlock("svg", _hoisted_1$6, _cache[0] || (_cache[0] = [createElementVNode("line", {
		x1: "18",
		y1: "6",
		x2: "6",
		y2: "18"
	}, null, -1), createElementVNode("line", {
		x1: "6",
		y1: "6",
		x2: "18",
		y2: "18"
	}, null, -1)]));
}
var CloseIcon_default = /* @__PURE__ */ export_helper_default(_sfc_main$4, [["render", _sfc_render$4]]);
var _hoisted_1$5 = ["data-visible"];
var _hoisted_2$1 = { class: "sonner-spinner" };
var Loader_default = /* @__PURE__ */ defineComponent({
	__name: "Loader",
	props: { visible: { type: Boolean } },
	setup(__props) {
		const bars = Array(12).fill(0);
		return (_ctx, _cache) => {
			return openBlock(), createElementBlock("div", {
				class: "sonner-loading-wrapper",
				"data-visible": _ctx.visible
			}, [createElementVNode("div", _hoisted_2$1, [(openBlock(true), createElementBlock(Fragment, null, renderList(unref(bars), (bar) => {
				return openBlock(), createElementBlock("div", {
					key: `spinner-bar-${bar}`,
					class: "sonner-loading-bar"
				});
			}), 128))])], 8, _hoisted_1$5);
		};
	}
});
var _sfc_main$3 = {};
var _hoisted_1$4 = {
	xmlns: "http://www.w3.org/2000/svg",
	viewBox: "0 0 20 20",
	fill: "currentColor",
	height: "20",
	width: "20"
};
function _sfc_render$3(_ctx, _cache) {
	return openBlock(), createElementBlock("svg", _hoisted_1$4, _cache[0] || (_cache[0] = [createElementVNode("path", {
		"fill-rule": "evenodd",
		d: "M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z",
		"clip-rule": "evenodd"
	}, null, -1)]));
}
var SuccessIcon_default = /* @__PURE__ */ export_helper_default(_sfc_main$3, [["render", _sfc_render$3]]);
var _sfc_main$2 = {};
var _hoisted_1$3 = {
	xmlns: "http://www.w3.org/2000/svg",
	viewBox: "0 0 20 20",
	fill: "currentColor",
	height: "20",
	width: "20"
};
function _sfc_render$2(_ctx, _cache) {
	return openBlock(), createElementBlock("svg", _hoisted_1$3, _cache[0] || (_cache[0] = [createElementVNode("path", {
		"fill-rule": "evenodd",
		d: "M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a.75.75 0 000 1.5h.253a.25.25 0 01.244.304l-.459 2.066A1.75 1.75 0 0010.747 15H11a.75.75 0 000-1.5h-.253a.25.25 0 01-.244-.304l.459-2.066A1.75 1.75 0 009.253 9H9z",
		"clip-rule": "evenodd"
	}, null, -1)]));
}
var InfoIcon_default = /* @__PURE__ */ export_helper_default(_sfc_main$2, [["render", _sfc_render$2]]);
var _sfc_main$1 = {};
var _hoisted_1$2 = {
	xmlns: "http://www.w3.org/2000/svg",
	viewBox: "0 0 24 24",
	fill: "currentColor",
	height: "20",
	width: "20"
};
function _sfc_render$1(_ctx, _cache) {
	return openBlock(), createElementBlock("svg", _hoisted_1$2, _cache[0] || (_cache[0] = [createElementVNode("path", {
		"fill-rule": "evenodd",
		d: "M9.401 3.003c1.155-2 4.043-2 5.197 0l7.355 12.748c1.154 2-.29 4.5-2.599 4.5H4.645c-2.309 0-3.752-2.5-2.598-4.5L9.4 3.003zM12 8.25a.75.75 0 01.75.75v3.75a.75.75 0 01-1.5 0V9a.75.75 0 01.75-.75zm0 8.25a.75.75 0 100-1.5.75.75 0 000 1.5z",
		"clip-rule": "evenodd"
	}, null, -1)]));
}
var WarningIcon_default = /* @__PURE__ */ export_helper_default(_sfc_main$1, [["render", _sfc_render$1]]);
var _sfc_main = {};
var _hoisted_1$1 = {
	xmlns: "http://www.w3.org/2000/svg",
	viewBox: "0 0 20 20",
	fill: "currentColor",
	height: "20",
	width: "20"
};
function _sfc_render(_ctx, _cache) {
	return openBlock(), createElementBlock("svg", _hoisted_1$1, _cache[0] || (_cache[0] = [createElementVNode("path", {
		"fill-rule": "evenodd",
		d: "M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z",
		"clip-rule": "evenodd"
	}, null, -1)]));
}
var ErrorIcon_default = /* @__PURE__ */ export_helper_default(_sfc_main, [["render", _sfc_render]]);
var _hoisted_1 = ["aria-label"];
var _hoisted_2 = [
	"data-sonner-theme",
	"dir",
	"data-theme",
	"data-rich-colors",
	"data-y-position",
	"data-x-position"
];
var isClient = typeof window !== "undefined" && typeof document !== "undefined";
function getDocumentDirection() {
	if (typeof window === "undefined") return "ltr";
	if (typeof document === "undefined") return "ltr";
	const dirAttribute = document.documentElement.getAttribute("dir");
	if (dirAttribute === "auto" || !dirAttribute) return window.getComputedStyle(document.documentElement).direction;
	return dirAttribute;
}
var Toaster_default = /* @__PURE__ */ defineComponent({
	name: "Toaster",
	inheritAttrs: false,
	__name: "Toaster",
	props: {
		id: {},
		invert: {
			type: Boolean,
			default: false
		},
		theme: { default: "light" },
		position: { default: "bottom-right" },
		closeButtonPosition: { default: "top-left" },
		hotkey: { default: () => ["altKey", "KeyT"] },
		richColors: {
			type: Boolean,
			default: false
		},
		expand: {
			type: Boolean,
			default: false
		},
		duration: {},
		gap: { default: GAP },
		visibleToasts: { default: VISIBLE_TOASTS_AMOUNT },
		closeButton: {
			type: Boolean,
			default: false
		},
		toastOptions: { default: () => ({}) },
		class: { default: "" },
		style: {},
		offset: { default: VIEWPORT_OFFSET },
		mobileOffset: { default: MOBILE_VIEWPORT_OFFSET },
		dir: { default: "auto" },
		swipeDirections: {},
		icons: {},
		containerAriaLabel: { default: "Notifications" }
	},
	setup(__props) {
		const props = __props;
		const attrs = useAttrs();
		const toasts = ref([]);
		const filteredToastsById = computed(() => {
			if (props.id) return toasts.value.filter((toast$1) => toast$1.toasterId === props.id);
			return toasts.value.filter((toast$1) => !toast$1.toasterId);
		});
		function filteredToasts(pos, index) {
			return filteredToastsById.value.filter((toast$1) => !toast$1.position && index === 0 || toast$1.position === pos);
		}
		const possiblePositions = computed(() => {
			const posList = filteredToastsById.value.filter((toast$1) => toast$1.position).map((toast$1) => toast$1.position);
			return posList.length > 0 ? Array.from(new Set([props.position].concat(posList))) : [props.position];
		});
		const toastsByPosition = computed(() => {
			const result = {};
			possiblePositions.value.forEach((pos) => {
				result[pos] = toasts.value.filter((t) => t.position === pos);
			});
			return result;
		});
		const heights = ref([]);
		const expanded = ref({});
		const interacting = ref(false);
		watchEffect(() => {
			possiblePositions.value.forEach((pos) => {
				if (!(pos in expanded.value)) expanded.value[pos] = false;
			});
		});
		const actualTheme = ref(props.theme !== "system" ? props.theme : typeof window !== "undefined" ? window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light" : "light");
		const listRef = ref(null);
		const lastFocusedElementRef = ref(null);
		const isFocusWithinRef = ref(false);
		const hotkeyLabel = props.hotkey.join("+").replace(/Key/g, "").replace(/Digit/g, "");
		function removeToast(toastToRemove) {
			if (!toasts.value.find((toast$1) => toast$1.id === toastToRemove.id)?.delete) ToastState.dismiss(toastToRemove.id);
			toasts.value = toasts.value.filter(({ id }) => id !== toastToRemove.id);
			setTimeout(() => {
				if (!toasts.value.find((t) => t.id === toastToRemove.id)) heights.value = heights.value.filter((h) => h.toastId !== toastToRemove.id);
			}, 250);
		}
		function onBlur(event) {
			if (isFocusWithinRef.value && !event.currentTarget?.contains?.(event.relatedTarget)) {
				isFocusWithinRef.value = false;
				if (lastFocusedElementRef.value) {
					lastFocusedElementRef.value.focus({ preventScroll: true });
					lastFocusedElementRef.value = null;
				}
			}
		}
		function onFocus(event) {
			if (event.target instanceof HTMLElement && event.target.dataset.dismissible === "false") return;
			if (!isFocusWithinRef.value) {
				isFocusWithinRef.value = true;
				lastFocusedElementRef.value = event.relatedTarget;
			}
		}
		function onPointerDown(event) {
			if (event.target) {
				if (event.target instanceof HTMLElement && event.target.dataset.dismissible === "false") return;
			}
			interacting.value = true;
		}
		watchEffect((onInvalidate) => {
			onInvalidate(ToastState.subscribe((toast$1) => {
				if (toast$1.dismiss) {
					requestAnimationFrame(() => {
						toasts.value = toasts.value.map((t) => t.id === toast$1.id ? {
							...t,
							delete: true
						} : t);
					});
					return;
				}
				nextTick(() => {
					const indexOfExistingToast = toasts.value.findIndex((t) => t.id === toast$1.id);
					if (indexOfExistingToast !== -1) toasts.value = [
						...toasts.value.slice(0, indexOfExistingToast),
						{
							...toasts.value[indexOfExistingToast],
							...toast$1
						},
						...toasts.value.slice(indexOfExistingToast + 1)
					];
					else toasts.value = [toast$1, ...toasts.value];
				});
			}));
		});
		watchEffect((onInvalidate) => {
			if (typeof window === "undefined") return;
			/**
			* If the theme prop is explicitly set (e.g., 'light' or 'dark'),
			* use it directly and stop watching for system preference.
			*/
			if (props.theme !== "system") {
				actualTheme.value = props.theme;
				return;
			}
			/**
			* Handle "system" theme:
			* Watch the user's OS-level color scheme preference and
			* apply 'dark' or 'light' accordingly.
			*/
			const darkMediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
			/**
			* Helper function to update the actualTheme value
			* based on current media query match.
			*
			* @param {boolean} matches - true if dark mode is preferred
			*/
			const updateTheme = (matches) => {
				actualTheme.value = matches ? "dark" : "light";
			};
			updateTheme(darkMediaQuery.matches);
			/**
			* Media query listener for changes to system preference
			* Compatible with modern browsers and legacy Safari.
			*/
			const handler = (event) => {
				updateTheme(event.matches);
			};
			try {
				darkMediaQuery.addEventListener("change", handler);
			} catch {
				darkMediaQuery.addListener(handler);
			}
			onInvalidate(() => {
				try {
					darkMediaQuery.removeEventListener("change", handler);
				} catch {
					darkMediaQuery.removeListener(handler);
				}
			});
		});
		watchEffect(() => {
			if (listRef.value && lastFocusedElementRef.value) {
				lastFocusedElementRef.value.focus({ preventScroll: true });
				lastFocusedElementRef.value = null;
				isFocusWithinRef.value = false;
			}
		});
		watchEffect(() => {
			if (toasts.value.length <= 1) Object.keys(expanded.value).forEach((pos) => {
				expanded.value[pos] = false;
			});
		});
		watchEffect((onInvalidate) => {
			function handleKeyDown(event) {
				const isHotkeyPressed = props.hotkey.every((key) => event[key] || event.code === key);
				const listRefItem = Array.isArray(listRef.value) ? listRef.value[0] : listRef.value;
				if (isHotkeyPressed) {
					possiblePositions.value.forEach((pos) => {
						expanded.value[pos] = true;
					});
					listRefItem?.focus();
				}
				const isItemActive = document.activeElement === listRef.value || listRefItem?.contains(document.activeElement);
				if (event.code === "Escape" && isItemActive) possiblePositions.value.forEach((pos) => {
					expanded.value[pos] = false;
				});
			}
			if (!isClient) return;
			document.addEventListener("keydown", handleKeyDown);
			onInvalidate(() => {
				document.removeEventListener("keydown", handleKeyDown);
			});
		});
		function handleMouseEnter(event) {
			const target = event.currentTarget;
			const position = target.getAttribute("data-y-position") + "-" + target.getAttribute("data-x-position");
			expanded.value[position] = true;
		}
		function handleMouseLeave(event) {
			if (!interacting.value) {
				const target = event.currentTarget;
				const position = target.getAttribute("data-y-position") + "-" + target.getAttribute("data-x-position");
				expanded.value[position] = false;
			}
		}
		function handleDragEnd() {
			Object.keys(expanded.value).forEach((pos) => {
				expanded.value[pos] = false;
			});
		}
		function handlePointerUp() {
			interacting.value = false;
		}
		function updateHeights(h) {
			heights.value = h;
		}
		function updateHeight(h) {
			const index = heights.value.findIndex((item) => item.toastId === h.toastId);
			if (index !== -1) heights.value[index] = h;
			else {
				const samePositionIndex = heights.value.findIndex((item) => item.position === h.position);
				if (samePositionIndex !== -1) heights.value.splice(samePositionIndex, 0, h);
				else heights.value.unshift(h);
			}
		}
		return (_ctx, _cache) => {
			return openBlock(), createElementBlock(Fragment, null, [createCommentVNode(" Remove item from normal navigation flow, only available via hotkey "), createElementVNode("section", {
				"aria-label": `${_ctx.containerAriaLabel} ${unref(hotkeyLabel)}`,
				tabIndex: -1,
				"aria-live": "polite",
				"aria-relevant": "additions text",
				"aria-atomic": "false"
			}, [(openBlock(true), createElementBlock(Fragment, null, renderList(possiblePositions.value, (pos, index) => {
				return openBlock(), createElementBlock("ol", mergeProps({
					key: pos,
					ref_for: true,
					ref_key: "listRef",
					ref: listRef,
					"data-sonner-toaster": "",
					"data-sonner-theme": actualTheme.value,
					class: props.class,
					dir: _ctx.dir === "auto" ? getDocumentDirection() : _ctx.dir,
					tabIndex: -1,
					"data-theme": _ctx.theme,
					"data-rich-colors": _ctx.richColors,
					"data-y-position": pos.split("-")[0],
					"data-x-position": pos.split("-")[1],
					style: {
						"--front-toast-height": `${heights.value[0]?.height || 0}px`,
						"--width": `${unref(TOAST_WIDTH)}px`,
						"--gap": `${_ctx.gap}px`,
						..._ctx.style,
						...unref(attrs).style,
						...unref(assignOffset)(_ctx.offset, _ctx.mobileOffset)
					}
				}, { ref_for: true }, _ctx.$attrs, {
					onBlur,
					onFocus,
					onMouseenter: handleMouseEnter,
					onMousemove: handleMouseEnter,
					onMouseleave: handleMouseLeave,
					onDragend: handleDragEnd,
					onPointerdown: onPointerDown,
					onPointerup: handlePointerUp
				}), [(openBlock(true), createElementBlock(Fragment, null, renderList(filteredToasts(pos, index), (toast$1, idx) => {
					return openBlock(), createBlock(Toast_default, {
						key: toast$1.id,
						heights: heights.value,
						icons: _ctx.icons,
						index: idx,
						toast: toast$1,
						defaultRichColors: _ctx.richColors,
						duration: _ctx.toastOptions?.duration ?? _ctx.duration,
						class: normalizeClass(_ctx.toastOptions?.class ?? ""),
						descriptionClass: _ctx.toastOptions?.descriptionClass,
						invert: _ctx.invert,
						visibleToasts: _ctx.visibleToasts,
						closeButton: _ctx.toastOptions?.closeButton ?? _ctx.closeButton,
						interacting: interacting.value,
						position: pos,
						closeButtonPosition: _ctx.toastOptions?.closeButtonPosition ?? _ctx.closeButtonPosition,
						style: normalizeStyle(_ctx.toastOptions?.style),
						unstyled: _ctx.toastOptions?.unstyled,
						classes: _ctx.toastOptions?.classes,
						cancelButtonStyle: _ctx.toastOptions?.cancelButtonStyle,
						actionButtonStyle: _ctx.toastOptions?.actionButtonStyle,
						"close-button-aria-label": _ctx.toastOptions?.closeButtonAriaLabel,
						toasts: toastsByPosition.value[pos],
						expandByDefault: _ctx.expand,
						gap: _ctx.gap,
						expanded: expanded.value[pos] || false,
						swipeDirections: props.swipeDirections,
						"onUpdate:heights": updateHeights,
						"onUpdate:height": updateHeight,
						onRemoveToast: removeToast
					}, {
						"close-icon": withCtx(() => [renderSlot(_ctx.$slots, "close-icon", {}, () => [createVNode(CloseIcon_default)])]),
						"loading-icon": withCtx(() => [renderSlot(_ctx.$slots, "loading-icon", {}, () => [createVNode(Loader_default, { visible: toast$1.type === "loading" }, null, 8, ["visible"])])]),
						"success-icon": withCtx(() => [renderSlot(_ctx.$slots, "success-icon", {}, () => [createVNode(SuccessIcon_default)])]),
						"error-icon": withCtx(() => [renderSlot(_ctx.$slots, "error-icon", {}, () => [createVNode(ErrorIcon_default)])]),
						"warning-icon": withCtx(() => [renderSlot(_ctx.$slots, "warning-icon", {}, () => [createVNode(WarningIcon_default)])]),
						"info-icon": withCtx(() => [renderSlot(_ctx.$slots, "info-icon", {}, () => [createVNode(InfoIcon_default)])]),
						_: 2
					}, 1032, [
						"heights",
						"icons",
						"index",
						"toast",
						"defaultRichColors",
						"duration",
						"class",
						"descriptionClass",
						"invert",
						"visibleToasts",
						"closeButton",
						"interacting",
						"position",
						"closeButtonPosition",
						"style",
						"unstyled",
						"classes",
						"cancelButtonStyle",
						"actionButtonStyle",
						"close-button-aria-label",
						"toasts",
						"expandByDefault",
						"gap",
						"expanded",
						"swipeDirections"
					]);
				}), 128))], 16, _hoisted_2);
			}), 128))], 8, _hoisted_1)], 2112);
		};
	}
});
// src/components/ui/sonner/Sonner.vue?vue&type=script&setup=true&lang.ts
var Sonner_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "Sonner",
	__ssrInlineRender: true,
	props: {
		id: {},
		invert: { type: Boolean },
		theme: {},
		position: {},
		closeButtonPosition: {},
		hotkey: {},
		richColors: { type: Boolean },
		expand: { type: Boolean },
		duration: {},
		gap: {},
		visibleToasts: {},
		closeButton: { type: Boolean },
		toastOptions: {},
		class: {},
		style: {},
		offset: {},
		mobileOffset: {},
		dir: {},
		swipeDirections: {},
		icons: {},
		containerAriaLabel: {}
	},
	setup(__props) {
		const props = __props;
		const mounted = ref(false);
		onMounted(() => {
			mounted.value = true;
		});
		return (_ctx, _push, _parent, _attrs) => {
			if (mounted.value) _push(ssrRenderComponent(unref(Toaster_default), mergeProps({ class: unref(cn$1)("toaster group", props.class) }, props, _attrs), {
				"success-icon": withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(ssrRenderComponent(unref(render$6), { class: "size-4" }, null, _parent, _scopeId));
					else return [createVNode(unref(render$6), { class: "size-4" })];
				}),
				"info-icon": withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(ssrRenderComponent(unref(render$2), { class: "size-4" }, null, _parent, _scopeId));
					else return [createVNode(unref(render$2), { class: "size-4" })];
				}),
				"warning-icon": withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(ssrRenderComponent(unref(render$3), { class: "size-4" }, null, _parent, _scopeId));
					else return [createVNode(unref(render$3), { class: "size-4" })];
				}),
				"error-icon": withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(ssrRenderComponent(unref(render$4), { class: "size-4" }, null, _parent, _scopeId));
					else return [createVNode(unref(render$4), { class: "size-4" })];
				}),
				"loading-icon": withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(`<div${_scopeId}>`);
						_push(ssrRenderComponent(unref(render$1), { class: "size-4 animate-spin" }, null, _parent, _scopeId));
						_push(`</div>`);
					} else return [createVNode("div", null, [createVNode(unref(render$1), { class: "size-4 animate-spin" })])];
				}),
				"close-icon": withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(ssrRenderComponent(unref(render$5), { class: "size-4" }, null, _parent, _scopeId));
					else return [createVNode(unref(render$5), { class: "size-4" })];
				}),
				_: 1
			}, _parent));
			else _push(`<!---->`);
		};
	}
});
// src/components/ui/sonner/Sonner.vue
var _sfc_setup$12 = Sonner_vue_vue_type_script_setup_true_lang_default.setup;
Sonner_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/ui/sonner/Sonner.vue");
	return _sfc_setup$12 ? _sfc_setup$12(props, ctx) : void 0;
};
var Sonner_default = Sonner_vue_vue_type_script_setup_true_lang_default;
// src/components/SearchBreadcrumbs.vue?vue&type=script&setup=true&lang.ts
var SearchBreadcrumbs_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "SearchBreadcrumbs",
	__ssrInlineRender: true,
	setup(__props) {
		const route = useRoute();
		const router = useRouter();
		const snapshot = usePublicData();
		const { t, te } = useI18n();
		const markets = {
			"/games": "marketTopup",
			"/services": "marketSocial",
			"/game-accounts": "marketGameAccounts",
			"/offers/gear": "marketGear",
			"/offers/membership": "marketMembership"
		};
		const routeLabels = {
			wallet: "customer.wallet",
			notifications: "ui.notifications",
			admin: "ui.admin"
		};
		const hasNavigableRoute = (path) => {
			const leaf = router.resolve(localizedPath(path, localeCode(route.params.locale))).matched.at(-1);
			return Boolean(leaf && !leaf.path.includes(":pathMatch"));
		};
		const crumbs = computed(() => stripLocale(route.path).split("/").filter(Boolean).map((part, index, all) => {
			const path = "/" + all.slice(0, index + 1).join("/");
			if (markets[path]) return {
				path,
				label: t("common." + markets[path]),
				linked: true
			};
			const key = routeLabels[part] || "common." + part.replace(/-([a-z])/g, (_match, letter) => letter.toUpperCase());
			const data = index === all.length - 1 ? snapshot.value : void 0;
			const title = data?.guide?.title || data?.detail?.name || data?.detail?.title || data?.translation?.title || data?.heading;
			return {
				path,
				label: title ? String(title) : te(key) ? t(key) : part.replace(/[-_]/g, " "),
				linked: hasNavigableRoute(path)
			};
		}).filter((crumb) => crumb.path !== "/offers"));
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			if (crumbs.value.length) {
				_push(`<nav${ssrRenderAttrs(mergeProps({
					class: "breadcrumbs",
					"aria-label": unref(te)("ui.breadcrumbs") ? unref(t)("ui.breadcrumbs") : "Breadcrumb"
				}, _attrs))} data-v-2556ff3e>`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(t)("common.home"))}`);
						else return [createTextVNode(toDisplayString$1(unref(t)("common.home")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`<!--[-->`);
				ssrRenderList(crumbs.value, (crumb, index) => {
					_push(`<!--[--><span aria-hidden="true" data-v-2556ff3e>/</span>`);
					if (index === crumbs.value.length - 1) _push(`<span aria-current="page" data-v-2556ff3e>${ssrInterpolate(crumb.label)}</span>`);
					else if (crumb.linked) _push(ssrRenderComponent(_component_LocaleLink, { to: crumb.path }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(crumb.label)}`);
							else return [createTextVNode(toDisplayString$1(crumb.label), 1)];
						}),
						_: 2
					}, _parent));
					else _push(`<span data-v-2556ff3e>${ssrInterpolate(crumb.label)}</span>`);
					_push(`<!--]-->`);
				});
				_push(`<!--]--></nav>`);
			} else _push(`<!---->`);
		};
	}
});
// src/components/SearchBreadcrumbs.vue
var _sfc_setup$11 = SearchBreadcrumbs_vue_vue_type_script_setup_true_lang_default.setup;
SearchBreadcrumbs_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/SearchBreadcrumbs.vue");
	return _sfc_setup$11 ? _sfc_setup$11(props, ctx) : void 0;
};
var SearchBreadcrumbs_default = /*#__PURE__*/ _plugin_vue_export_helper_default(SearchBreadcrumbs_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-2556ff3e"]]);
// src/App.vue?vue&type=script&setup=true&lang.ts
var App_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "App",
	__ssrInlineRender: true,
	props: {
		initialIdentity: {},
		initialLocale: {},
		initialLocaleImplicit: { type: Boolean }
	},
	setup(__props) {
		const PublicCatalog = defineAsyncComponent(() => import("./assets/PublicCatalog-DERmsZqG.js").then((n) => n.n));
		const props = __props;
		const session = useSession();
		const route = useRoute();
		const router = useRouter();
		const { t, locale } = useI18n();
		const visibleNavigation = computed(() => marketNavigation.filter(({ href }) => websiteSettings.value.markets[marketSettingByHref[href]]));
		const contactLinks = computed(() => [
			["WhatsApp", websiteSettings.value.contact.whatsapp_url],
			["LINE", websiteSettings.value.contact.line_url],
			["Facebook", websiteSettings.value.contact.facebook_url],
			["Instagram", websiteSettings.value.contact.instagram_url],
			["YouTube", websiteSettings.value.contact.youtube_url]
		].filter((item) => !!item[1]));
		const publicNotice = computed(() => {
			const setting = websiteSettings.value.maintenance.enabled ? websiteSettings.value.maintenance : websiteSettings.value.announcement;
			const message = "message" in setting ? setting.message : setting.text;
			if (!setting.enabled || !message) return "";
			const now = Date.now();
			if ("starts_at" in setting && setting.starts_at && Date.parse(setting.starts_at) > now) return "";
			if ("ends_at" in setting && setting.ends_at && Date.parse(setting.ends_at) < now) return "";
			return message;
		});
		const currentPath = computed(() => stripLocale(route.path));
		const previewMode = computed(() => route.meta.preview === true);
		const marketClosed = computed(() => marketNavigation.some(({ href }) => isMarketPathActive(currentPath.value, href) && !websiteSettings.value.markets[marketSettingByHref[href]]));
		const maintenancePage = computed(() => websiteSettings.value.maintenance.enabled && (currentPath.value === "/" || /^\/(games|shop|services|offers|game-accounts|cart|checkout)(?:\/|$)/.test(currentPath.value)));
		const marketPage = computed(() => [
			"/games",
			"/services",
			"/game-accounts",
			"/offers/gear",
			"/offers/membership"
		].includes(currentPath.value));
		const authPage = computed(() => ["/login", "/register"].includes(currentPath.value));
		const customerPage = computed(() => (route.meta.customer === true || currentPath.value === "/notifications") && session.account?.role === "customer");
		const unifiedAccount = computed(() => route.meta.unifiedAccount === true && customerPage.value);
		const quickLinksVisible = ref(currentPath.value !== "/");
		function syncQuickLinksVisibility() {
			quickLinksVisible.value = currentPath.value !== "/" || window.scrollY > Math.max(120, window.innerHeight * .55);
		}
		function updateSeoMetadata() {
			if (typeof document === "undefined") return;
			const settings = websiteSettings.value;
			if (settings.seo.title) document.title = settings.seo.title;
			if (settings.seo.description) {
				let description = document.querySelector("meta[name=\"description\"]");
				if (!description) {
					description = document.createElement("meta");
					description.name = "description";
					document.head.append(description);
				}
				description.content = settings.seo.description;
			}
			const hostname = window.location.hostname.toLowerCase();
			const localHost = hostname === "localhost" || hostname.endsWith(".localhost") || /^127\./.test(hostname) || hostname === "::1" || hostname === "[::1]";
			const notFoundRoute = route.matched.at(-1)?.path.includes(":pathMatch") ?? false;
			const privateRoute = previewMode.value || route.meta.account === true || authPage.value || currentPath.value === "/recovery" || notFoundRoute || Object.keys(route.query).length > 0;
			const indexable = settings.seo.robots === "index" && !localHost && !privateRoute;
			let robots = document.querySelector("meta[name=\"robots\"]");
			if (!robots) {
				robots = document.createElement("meta");
				robots.name = "robots";
				document.head.append(robots);
			}
			robots.content = indexable ? "index,follow" : "noindex,nofollow,noarchive";
			let canonicalUrl;
			if (indexable && settings.seo.canonical_url) try {
				const configured = new URL(settings.seo.canonical_url);
				const canonicalHost = configured.hostname.toLowerCase();
				if (configured.protocol === "https:" && canonicalHost !== "localhost" && !canonicalHost.endsWith(".localhost") && !/^127\./.test(canonicalHost) && canonicalHost !== "::1" && canonicalHost !== "[::1]") canonicalUrl = new URL("/v4" + route.path, configured.origin).toString();
			} catch {}
			let canonical = document.querySelector("link[rel=\"canonical\"]");
			let openGraphUrl = document.querySelector("meta[property=\"og:url\"]");
			if (canonicalUrl) {
				if (!canonical) {
					canonical = document.createElement("link");
					canonical.rel = "canonical";
					document.head.append(canonical);
				}
				canonical.href = canonicalUrl;
				if (!openGraphUrl) {
					openGraphUrl = document.createElement("meta");
					openGraphUrl.setAttribute("property", "og:url");
					document.head.append(openGraphUrl);
				}
				openGraphUrl.content = canonicalUrl;
			} else {
				canonical?.remove();
				openGraphUrl?.remove();
			}
		}
		watch(() => [route.fullPath, websiteSettings.value], updateSeoMetadata, { immediate: true });
		const email = ref("");
		const password = ref("");
		const name = ref("");
		const referral = ref("");
		const confirmation = ref("");
		const termsAccepted = ref(false);
		const registering = ref(currentPath.value === "/register");
		const credentialsLabels = computed(() => authCredentialsCopy(locale.value));
		const error = ref("");
		const busy = ref(false);
		watch(() => route.path, async (_path, previousPath) => {
			registering.value = currentPath.value === "/register";
			if (session.checked && (authPage.value || ["/login", "/register"].includes(stripLocale(previousPath)))) error.value = "";
			password.value = "";
			confirmation.value = "";
			termsAccepted.value = false;
			await nextTick();
			syncQuickLinksVisibility();
			document.querySelector("#main-content")?.focus();
		});
		const privatePage = computed(() => route.meta.account === true && !session.account);
		const credentialsPanel = computed(() => (authPage.value || privatePage.value) && !session.account);
		const authSurface = computed(() => credentialsPanel.value || currentPath.value === "/recovery");
		const credentialsSwitch = computed(() => authPage.value ? {
			path: registering.value ? "/login" : "/register",
			query: route.query,
			hash: route.hash
		} : void 0);
		const quickLinks = computed(() => {
			const markets = visibleNavigation.value;
			const market = markets.find((item) => isMarketPathActive(currentPath.value, item.href));
			const games = markets.find((item) => item.href === "/games");
			const accounts = markets.find((item) => item.href === "/game-accounts");
			if (currentPath.value.startsWith("/admin") || authPage.value || authSurface.value) return [];
			return [
				{
					href: "/",
					label: "home",
					icon: House
				},
				games,
				market && market.href !== "/games" ? market : accounts,
				customerPage.value ? {
					href: "/account",
					label: "account",
					icon: UserRound
				} : {
					href: "/promotions",
					label: "promotions",
					icon: Tag
				},
				{
					href: "/help",
					label: "help",
					icon: Headset
				}
			].filter((item) => !!item);
		});
		async function initialize(identity) {
			error.value = "";
			try {
				await session.refresh(identity);
			} catch (failure) {
				error.value = authSurface.value ? t("common.loadError") : failure.message;
			}
		}
		let unreadTimer;
		let stopSessionRecovery;
		const sessionChecks = /* @__PURE__ */ new WeakMap();
		function updateUnread() {
			if (!previewMode.value && !document.hidden) session.refreshUnreadNotifications().catch(() => void 0);
		}
		watch(() => session.account?.id, () => {
			session.unreadNotifications = 0;
			updateUnread();
		});
		onMounted(() => {
			if ("standalone" in navigator && navigator.standalone) document.documentElement.classList.add("pwa-standalone");
			syncQuickLinksVisibility();
			window.addEventListener("scroll", syncQuickLinksVisibility, { passive: true });
			window.addEventListener("resize", syncQuickLinksVisibility, { passive: true });
			stopSessionRecovery = observeUnauthorized(() => {
				const account = session.account;
				if (!account) return;
				return () => {
					const pending = sessionChecks.get(account);
					if (pending) return pending;
					const check = session.confirmExpiry(account).finally(() => sessionChecks.delete(account));
					sessionChecks.set(account, check);
					return check;
				};
			});
			const viewport = document.querySelector("meta[name=\"viewport\"]");
			if (viewport && "virtualKeyboard" in navigator && !viewport.content.includes("interactive-widget")) viewport.content += ", interactive-widget=resizes-content";
			if (!previewMode.value) initialize(props.initialIdentity);
			const pathLocale = route.path.split("/")[1];
			if (props.initialLocaleImplicit || !supportedLocale(pathLocale)) {
				const path = localizedPath(route.path, storedLocale() || props.initialLocale || "th");
				if (path !== route.path) router.replace({
					path,
					query: route.query,
					hash: route.hash
				});
			}
			if (!previewMode.value) updateLiveWebsite();
			unreadTimer = window.setInterval(updateUnread, 3e4);
			document.addEventListener("visibilitychange", updateUnread);
		});
		function updateLiveWebsite() {
			loadWebsiteSettings().then((settings) => {
				if (settings.brand.favicon_url) {
					let icon = document.querySelector("link[rel~=\"icon\"]");
					if (!icon) {
						icon = document.createElement("link");
						icon.rel = "icon";
						document.head.append(icon);
					}
					icon.href = settings.brand.favicon_url;
				}
			}).catch(() => void 0);
		}
		watch(previewMode, (preview) => {
			if (preview) return;
			initialize();
			updateLiveWebsite();
		});
		onUnmounted(() => {
			stopSessionRecovery?.();
			window.removeEventListener("scroll", syncQuickLinksVisibility);
			window.removeEventListener("resize", syncQuickLinksVisibility);
			window.clearInterval(unreadTimer);
			document.removeEventListener("visibilitychange", updateUnread);
		});
		async function authenticate() {
			if (busy.value || !session.checked) return;
			busy.value = true;
			error.value = "";
			const isRegistration = registering.value;
			try {
				if (isRegistration) {
					if (password.value !== confirmation.value) {
						error.value = t("validation.passwordMismatch");
						return;
					}
					if (!termsAccepted.value) {
						error.value = credentialsLabels.value.needAck;
						return;
					}
					await session.register(name.value, email.value, password.value, referral.value);
				} else await session.login(email.value, password.value);
				password.value = "";
				confirmation.value = "";
				termsAccepted.value = false;
				registering.value = false;
				if (authPage.value) {
					const game = route.query.game;
					const packageHash = route.hash;
					let language = locale.value;
					if (!storedLocale()) try {
						const preference = await api("market/account/locale");
						if (preference.configured) language = supportedLocale(preference.locale) ?? language;
					} catch {}
					const returnTarget = safeAccountReturnTarget(route.query.next, session.account?.role, language);
					if (returnTarget) await router.replace(returnTarget);
					else if (session.account?.role === "customer" && typeof game === "string" && /^[1-9]\d{0,14}$/.test(game)) {
						let hash = "";
						if (packageHash.startsWith("#package-")) {
							const id = /^#package-([1-9]\d{0,9})$/.exec(packageHash)?.[1];
							hash = id && Number(id) <= 2 ** 31 - 1 ? packageHash : "#package-0";
						}
						await router.replace({
							path: localizedPath("/games", language),
							query: { game },
							hash
						});
					} else await router.replace(localizedPath(session.account?.role === "admin" ? "/admin" : "/account", language));
				}
			} catch (failure) {
				const status = failure?.status;
				if (status === 429) error.value = t("errors.rateLimited");
				else if (status && status >= 400 && status < 500) error.value = isRegistration ? credentialsLabels.value.registerError : credentialsLabels.value.credentialError;
				else error.value = t("common.loadError");
			} finally {
				busy.value = false;
			}
		}
		function safeAccountReturnTarget(candidate, role, fallbackLocale) {
			if (candidate === "support") candidate = localizedPath("/support", fallbackLocale);
			if (typeof candidate !== "string" || candidate.length > 2048 || !candidate.startsWith("/") || candidate.startsWith("//") || candidate.includes("\\") || /[\u0000-\u001f\u007f]/.test(candidate) || /%(?:2f|5c)/i.test(candidate)) return;
			let targetUrl;
			try {
				targetUrl = new URL(candidate, window.location.origin);
			} catch {
				return;
			}
			if (targetUrl.origin !== window.location.origin) return;
			let targetPath = targetUrl.pathname;
			if (targetPath.startsWith("/v4/")) targetPath = targetPath.slice(3);
			if (targetPath === "/v4" || targetPath === "/v4/") return;
			if (!supportedLocale(targetPath.split("/")[1])) targetPath = localizedPath(targetPath, fallbackLocale);
			let resolved;
			try {
				resolved = router.resolve(targetPath + targetUrl.search);
			} catch {
				return;
			}
			if (!resolved.meta.account) return;
			const customerOnly = resolved.meta.customer === true || stripLocale(resolved.path) === "/notifications";
			if (role === "customer" && !customerOnly) return;
			if (role === "admin" && customerOnly) return;
			if (role !== "customer" && role !== "admin") return;
			if (candidate.includes("#")) {
				if (resolved.meta.unifiedAccount === true && [
					"#personal",
					"#security",
					"#settings",
					"#password",
					"#devices",
					"#notifications",
					"#privacy"
				].includes(targetUrl.hash)) return resolved.fullPath + targetUrl.hash;
				return;
			}
			return resolved.fullPath;
		}
		async function logout() {
			error.value = "";
			try {
				await session.logout();
				await router.replace(localizedPath("/", locale.value));
			} catch (failure) {
				error.value = failure.message;
			}
		}
		function switchAuth() {
			registering.value = !registering.value;
			error.value = "";
			password.value = "";
			confirmation.value = "";
			termsAccepted.value = false;
		}
		return (_ctx, _push, _parent, _attrs) => {
			const _component_RouterView = resolveComponent("RouterView");
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[--><a class="skip-link" href="#main-content" tabindex="0">${ssrInterpolate(_ctx.$t("ui.skipContent"))}</a>`);
			if (previewMode.value) {
				_push(`<div id="main-content" tabindex="-1">`);
				_push(ssrRenderComponent(_component_RouterView, null, null, _parent));
				_push(`</div>`);
			} else {
				_push(`<!--[-->`);
				_push(ssrRenderComponent(SharedHeader_default, { onLogout: logout }, null, _parent));
				_push(ssrRenderComponent(PwaNetworkStatus_default, null, null, _parent));
				_push(ssrRenderComponent(PwaInstallPrompt_default, { style: !authSurface.value ? null : { display: "none" } }, null, _parent));
				_push(ssrRenderComponent(PwaUpdateNotice_default, null, null, _parent));
				if (publicNotice.value && !authSurface.value) _push(`<p class="site-announcement" role="status">${ssrInterpolate(publicNotice.value)}</p>`);
				else _push(`<!---->`);
				_push(`<main id="main-content" tabindex="-1" class="${ssrRenderClass([{
					"storefront-workspace": currentPath.value === "/",
					"market-workspace": marketPage.value,
					"admin-workspace": currentPath.value.startsWith("/admin"),
					"commerce-workspace": [
						"/shop",
						"/games",
						"/wallet"
					].includes(currentPath.value),
					"customer-workspace": customerPage.value,
					"auth-workspace": authSurface.value
				}, "workspace"])}">`);
				if (unref(locale) !== "th" && !authSurface.value && !unifiedAccount.value) _push(`<p class="translation-notice">${ssrInterpolate(unref(t)("common.preview"))} · ${ssrInterpolate(unref(t)("common.translationPending"))}</p>`);
				else _push(`<!---->`);
				if (!customerPage.value && !authSurface.value) _push(ssrRenderComponent(SearchBreadcrumbs_default, null, null, _parent));
				else _push(`<!---->`);
				if (error.value && unref(session).account) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
				else _push(`<!---->`);
				if (credentialsPanel.value) _push(ssrRenderComponent(AuthLayout_default, {
					title: registering.value ? unref(t)("ui.register") : unref(t)("common.login"),
					subtitle: registering.value ? credentialsLabels.value.registerIntro : credentialsLabels.value.loginIntro
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(ssrRenderComponent(AuthCredentialsForm_default, {
							email: email.value,
							"onUpdate:email": ($event) => email.value = $event,
							password: password.value,
							"onUpdate:password": ($event) => password.value = $event,
							confirmation: confirmation.value,
							"onUpdate:confirmation": ($event) => confirmation.value = $event,
							name: name.value,
							"onUpdate:name": ($event) => name.value = $event,
							referral: referral.value,
							"onUpdate:referral": ($event) => referral.value = $event,
							terms: termsAccepted.value,
							"onUpdate:terms": ($event) => termsAccepted.value = $event,
							registering: registering.value,
							busy: busy.value,
							checked: unref(session).checked,
							expired: unref(session).expired,
							"password-updated": unref(route).query.updated === "1",
							error: error.value,
							"switch-to": credentialsSwitch.value,
							onSubmit: authenticate,
							onSwitchAuth: switchAuth,
							onRetry: ($event) => initialize()
						}, null, _parent, _scopeId));
						else return [createVNode(AuthCredentialsForm_default, {
							email: email.value,
							"onUpdate:email": ($event) => email.value = $event,
							password: password.value,
							"onUpdate:password": ($event) => password.value = $event,
							confirmation: confirmation.value,
							"onUpdate:confirmation": ($event) => confirmation.value = $event,
							name: name.value,
							"onUpdate:name": ($event) => name.value = $event,
							referral: referral.value,
							"onUpdate:referral": ($event) => referral.value = $event,
							terms: termsAccepted.value,
							"onUpdate:terms": ($event) => termsAccepted.value = $event,
							registering: registering.value,
							busy: busy.value,
							checked: unref(session).checked,
							expired: unref(session).expired,
							"password-updated": unref(route).query.updated === "1",
							error: error.value,
							"switch-to": credentialsSwitch.value,
							onSubmit: authenticate,
							onSwitchAuth: switchAuth,
							onRetry: ($event) => initialize()
						}, null, 8, [
							"email",
							"onUpdate:email",
							"password",
							"onUpdate:password",
							"confirmation",
							"onUpdate:confirmation",
							"name",
							"onUpdate:name",
							"referral",
							"onUpdate:referral",
							"terms",
							"onUpdate:terms",
							"registering",
							"busy",
							"checked",
							"expired",
							"password-updated",
							"error",
							"switch-to",
							"onRetry"
						])];
					}),
					_: 1
				}, _parent));
				else if (maintenancePage.value || marketClosed.value) {
					_push(`<section class="surface" role="status"><h1>${ssrInterpolate(unref(websiteSettings).brand.name)}</h1><p>${ssrInterpolate(maintenancePage.value ? unref(websiteSettings).maintenance.message || _ctx.$t("storefront.catalogUnavailable") : _ctx.$t("storefront.catalogUnavailable"))}</p>`);
					_push(ssrRenderComponent(_component_LocaleLink, { to: "/help" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("common.help"))}`);
							else return [createTextVNode(toDisplayString$1(_ctx.$t("common.help")), 1)];
						}),
						_: 1
					}, _parent));
					_push(`</section>`);
				} else if (unref(session).checked && !unref(session).account && currentPath.value === "/games") _push(ssrRenderComponent(unref(PublicCatalog), { domain: "games" }, null, _parent));
				else if (!unref(session).checked && !error.value) _push(`<p role="status">${ssrInterpolate(_ctx.$t("ui.checkingSession"))}</p>`);
				else if (unifiedAccount.value) _push(ssrRenderComponent(_component_RouterView, { key: "my-account" }, null, _parent));
				else if (customerPage.value) {
					_push(`<div class="customer-layout">`);
					_push(ssrRenderComponent(CustomerNavigation_default, null, null, _parent));
					_push(`<div class="customer-main">`);
					_push(ssrRenderComponent(_component_RouterView, { key: unref(stripLocale)(_ctx.$route.path) }, null, _parent));
					_push(`</div></div>`);
				} else if (unref(route).meta.customer === true) _push(`<p class="surface" role="alert">${ssrInterpolate(_ctx.$t("customer.accountOnly"))}</p>`);
				else _push(ssrRenderComponent(_component_RouterView, { key: unref(stripLocale)(_ctx.$route.path) }, null, _parent));
				_push(`</main><footer class="brand-footer"><div class="footer-brand"><strong>${ssrInterpolate(unref(websiteSettings).brand.name)}</strong><p>${ssrInterpolate(unref(websiteSettings).footer.text || _ctx.$t("app.006"))}</p><small>${ssrInterpolate(_ctx.$t("app.paymentUnavailable"))}</small>`);
				if (unref(websiteSettings).contact.email) _push(`<span>${ssrInterpolate(unref(websiteSettings).contact.email)}</span>`);
				else _push(`<!---->`);
				if (unref(websiteSettings).contact.phone) _push(`<span>${ssrInterpolate(unref(websiteSettings).contact.phone)}</span>`);
				else _push(`<!---->`);
				_push(`<!--[-->`);
				ssrRenderList(contactLinks.value, ([name, href]) => {
					_push(`<a${ssrRenderAttr("href", href)} target="_blank" rel="noopener noreferrer">${ssrInterpolate(name)}</a>`);
				});
				_push(`<!--]--></div><div class="footer-markets"><h2>${ssrInterpolate(_ctx.$t("app.009"))}</h2><!--[-->`);
				ssrRenderList(visibleNavigation.value, (item) => {
					_push(ssrRenderComponent(_component_LocaleLink, {
						key: item.href,
						to: item.href
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(unref(t)("common." + item.label))}`);
							else return [createTextVNode(toDisplayString$1(unref(t)("common." + item.label)), 1)];
						}),
						_: 2
					}, _parent));
				});
				_push(`<!--]--></div><div><h2>${ssrInterpolate(_ctx.$t("app.010"))}</h2>`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/news" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("common.news"))}`);
						else return [createTextVNode(toDisplayString$1(_ctx.$t("common.news")), 1)];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/skins" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("common.skins"))}`);
						else return [createTextVNode(toDisplayString$1(_ctx.$t("common.skins")), 1)];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/events" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("common.events"))}`);
						else return [createTextVNode(toDisplayString$1(_ctx.$t("common.events")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</div><div><h2>${ssrInterpolate(_ctx.$t("app.011"))}</h2>`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/help" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("common.help"))}`);
						else return [createTextVNode(toDisplayString$1(_ctx.$t("common.help")), 1)];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/account" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("common.account"))}`);
						else return [createTextVNode(toDisplayString$1(_ctx.$t("common.account")), 1)];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/contact" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("app.012"))}`);
						else return [createTextVNode(toDisplayString$1(_ctx.$t("app.012")), 1)];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/about" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("app.014"))}`);
						else return [createTextVNode(toDisplayString$1(_ctx.$t("app.014")), 1)];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/pages" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(locale) === "th" ? "ข้อมูลเว็บไซต์" : "Site pages")}`);
						else return [createTextVNode(toDisplayString$1(unref(locale) === "th" ? "ข้อมูลเว็บไซต์" : "Site pages"), 1)];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/faq" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("app.015"))}`);
						else return [createTextVNode(toDisplayString$1(_ctx.$t("app.015")), 1)];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/knowledge" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("app.016"))}`);
						else return [createTextVNode(toDisplayString$1(_ctx.$t("app.016")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</div><div class="footer-meta"><span>© ${ssrInterpolate(unref(websiteSettings).brand.name)}</span>`);
				_push(ssrRenderComponent(GameArtCredits_default, null, null, _parent));
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/policies" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("app.013"))}`);
						else return [createTextVNode(toDisplayString$1(_ctx.$t("app.013")), 1)];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/policies/cookies" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("app.017"))}`);
						else return [createTextVNode(toDisplayString$1(_ctx.$t("app.017")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</div></footer>`);
				if (quickLinks.value.length) {
					_push(`<nav class="market-quick-links"${ssrRenderAttr("aria-label", unref(t)("common.menu"))}${ssrRenderAttr("aria-hidden", !quickLinksVisible.value)}${ssrIncludeBooleanAttr(quickLinksVisible.value ? void 0 : true) ? " inert" : ""}><!--[-->`);
					ssrRenderList(quickLinks.value, (item) => {
						_push(ssrRenderComponent(_component_LocaleLink, {
							key: item.href,
							to: item.href
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									ssrRenderVNode(_push, createVNode(resolveDynamicComponent(item.icon), {
										size: 22,
										"aria-hidden": "true"
									}, null), _parent, _scopeId);
									_push(`<span${_scopeId}>${ssrInterpolate(unref(t)("common." + item.label))}</span>`);
								} else return [(openBlock(), createBlock(resolveDynamicComponent(item.icon), {
									size: 22,
									"aria-hidden": "true"
								})), createVNode("span", null, toDisplayString$1(unref(t)("common." + item.label)), 1)];
							}),
							_: 2
						}, _parent));
					});
					_push(`<!--]--></nav>`);
				} else _push(`<!---->`);
				_push(ssrRenderComponent(unref(Sonner_default), { "rich-colors": "" }, null, _parent));
				_push(`<!--]-->`);
			}
			_push(`<!--]-->`);
		};
	}
});
// src/App.vue
var _sfc_setup$10 = App_vue_vue_type_script_setup_true_lang_default.setup;
App_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/App.vue");
	return _sfc_setup$10 ? _sfc_setup$10(props, ctx) : void 0;
};
var App_default = App_vue_vue_type_script_setup_true_lang_default;
// src/services/game-name-index.ts
var key = (name) => name.trim().toLocaleLowerCase();
function useDuplicateGameNames(games) {
	const duplicates = computed(() => {
		const seen = /* @__PURE__ */ new Set();
		const repeated = /* @__PURE__ */ new Set();
		for (const game of games.value ?? []) {
			const name = key(game.name);
			if (seen.has(name)) repeated.add(name);
			seen.add(name);
		}
		return repeated;
	});
	return (name) => duplicates.value.has(key(name));
}
// src/services/content-status.ts
var bangkokDayFormatter = new Intl.DateTimeFormat("en", {
	timeZone: "Asia/Bangkok",
	year: "numeric",
	month: "2-digit",
	day: "2-digit"
});
function bangkokDay(value) {
	const parts = bangkokDayFormatter.formatToParts(value);
	return [
		"year",
		"month",
		"day"
	].map((key) => parts.find((part) => part.type === key).value).join("-");
}
function snapshotAvailability(availability) {
	if (availability === "available" || availability === "upcoming" || availability === "ended") return availability;
	return "unverified";
}
function promotionStatus({ verified, is_sample, availability }) {
	return verified || is_sample === true ? snapshotAvailability(availability) : "unverified";
}
function contentStatus(article, now = /* @__PURE__ */ new Date()) {
	if (article.is_sample === true) return snapshotAvailability(article.availability);
	if (!article.verified) return "unverified";
	const today = bangkokDay(now);
	if (article.ends_at && new Date(article.ends_at) <= now || !article.ends_at && article.sale_end_date && article.sale_end_date < today) return "ended";
	if (article.starts_at && new Date(article.starts_at) > now || !article.starts_at && article.release_date && article.release_date > today) return "upcoming";
	return article.starts_at || article.release_date ? "available" : "unverified";
}
function intersectsMonth(article, month) {
	const start = article.starts_at ? bangkokDay(new Date(article.starts_at)) : article.release_date;
	const end = article.ends_at ? bangkokDay(new Date(article.ends_at)) : article.sale_end_date || start;
	return Boolean(start && end && start.slice(0, 7) <= month && end.slice(0, 7) >= month);
}
// src/assets/editorial/sample-break-time-play-320.webp?url
var sample_break_time_play_320_default = "data:image/webp;base64,UklGRg4JAABXRUJQVlA4IAIJAAAwOACdASpAAbQAPlEokkYjoqGhI7VYcHAKCWduu7FOI4VsEOyh6T9wRzvunVU7q+j1116LzG6D7g5ccO/lErHR6L/88vH8z/8w7shU5zOAjzF43NHQwri1W8Bz4sh7NOCAwUO8SPoqk5HAbCvF+AOM+Di1AqALITKYTXxxaFe6TeeSVu1kjb9fLyDWeAcKfvrM4pVndIm4dBMm73S8Zl+3LAPDHvjP6OXdnwn/Y0gAX+49nEBKAi3DyXrNFcvgth/F0QLzac2Zfx/eluYwRDOxOd9V0t3JUisbv1RFZvTQN6G93IfKxU7Hi8tBehf9t8x2k+5QGx1F335ksBhrqDu63P0LOcdeoiAVJve2qpPZQWqqeWh4joIL7smV+Rbjpu6BDcnjuGLwIFbLqeCZO7m5rOq4bfCtJaN3EFMpBQflcIj0q3utNUEMm2W0NUOziPATa2RxzKYYdwEHK/3FbbvTBSPrM3tPsFOvUPCsF8aF4MdthL0vOZHKWgoDRTqRZ7k2kAP8MobK1g2W1rS4Ayyn8vNkPo0EZNAmnN3t/nU5kgkUl0GjXkQcTWcxID8N0CpP1o3gjMnL8BGTHVcTRKdxrehdRRyHGvu0AAD+/IeLwzFwKq5b8kFJyIYSJLGte1NvPpcAlUsOg7qRsph/udG9mamWVL1kPtqDKIXuFn2/XkMWx8xoh0VsFUeNxioz1HCi8x4uHVKx7jiDUBMDb4vZrUABwE5/VnF0Murfw8ILrMVlKUU4otb76BrSpQPjfaOUx8k8M/afLcFZ7YkO0xiGnJrWA/W4VxE/RM/IxhVDas32K70U85ALkvIKUJUxY/D30yeNv0cshZrVjLkO0mKzm6wo6sW4IZot0D2CgvXeQASpkzL6OGVv1Rnfu9MqpbBRlKborKrcjdlGdds/ThB5xxhiGeI44T/Nx77Z/ISfq3ghIWDJdIkkoamWwHkZ3FRqiXpF3HTmnxxhbUUXIHET02fLrh2lXpvyGQoMkxYvSlXa3aZk1sHpNSlzHB24zY0uR91clX2vUOAlCQjofqe5O2MegPsnLKosuUo3n2sCB3pywkKsQnhTrO2oUKcKYl7dm+EFdYL91YjCacsxv/zbmix/rnLnL4/yeHyOTikealyNgyQaxd/7afG2vT+Z5Y90CoCUuTjfAayX0EcIoUmvfs0v9Ew1hwdPZ4kXdGm2VzGR6bWzf8dY7Ya9XgIYVHUFMSuJGjxokf19FXW5RWO8qlypMo83T/owGJWe+8XEYJW1Fh6MZefLkmW1CEIVCRpVYxZwTnQlwO/AnTrZeCtkWi0OrBczvMnddhfg+vX6ppi3WOErrbgapolKoOFxfJEppwGpDfAp370J4gMiE+SZtSH1Sdy69ofo4P4qvkdFsDbhiqTrdTN9/4VK9IJ9SzyFJyrGy4Kli4gVj/b8MfwLejd0mzHwb+IqSjTCocdhSxgTSwixqzDtONpRE9/6CrCivkKUdX6ypzNKG8UQvAkTIt7Shp5R6XeCx2X9WKeq2P1ah4JXDNFgwbhsxgEfT8EJ3/w7UDZbCz0hQvYumH84dwB5sCkf6tsrU2Efepb0TjBoN6LTL22S4Q9NzOf7e9AAk7Kx0FCI7rtxF5dfkWGxtpEqRJOgRDQ9rMOAgxen32jnIgc04RyuZ0JqraFiehBZJNn+Fu37Lc9CjCpE/V6jpotQTCOi6sK6JJBhEYcUoTAMwTG+LEcwo+6IEdyLhDai8RydS9bTKPV5gMPxgdiizfjQ/xe5OBWIHIKW9UpLpT5R7BqBPijn914346u4i0LnWA9uzFGtjMhWkXdHMNEgUkLnh+xFJ5inLJu6cEqD8hzqcE1RpzT46V2b03cNhDfXZHIhERDEIcaie9CwUo6cS3EU3a5/rvldQyULXjsWBksVSWOwMBIFdMiGd9JVEnUbofJwymfgC3r9qd0CI+lCPUDC/t/XraEKyhau+m69yZDM/GF8JCOYzUQeQPcuqScEw6O4w0ZxAXt4FZYOEAR0/W86/3qS0SLPgPY1v/2O1EGlYWRMNUgOJxZUGX7H/V3+2LdjK2VhuPtJ5vpZIR/Oz1PNlp5nh0u6qIWZDf4I7BP0sdpP00lIsK+1iRh5kjpto8/ycKB+jI0CPaS/O5SMemKLlB98gtnxBTNYQViQHkYxNpM1Z9zhrqSKgwvK7lBljOe07Ct6Tyy0S4CvnfY8rNGSXZaTZCaXemW8EJbjLnXzh8imQRxwXAtg35cHKDI7xi24+m21NFKEj1a/dYz4D9so+U9CF8rPLnuDeX95wvLAHWtv94TJ4eyosM/to3Gw4PCFc0ExM7CIvHIps1XtwY9h+/DntBlh6ccrG+0TUojymJS+h0WJ/CSP4peuyt8HcVPXBhPPJsT/snAB6RNgfHM/p527tzPRpdiuoAl4PtE6vBFzzPPo/bY3q4uVSXibPQyYDg4BevUklxYKq2WMkrM7NSHh7lN9GxZv90aWL4q2xJsuP//SnXDgYvbL6w2CwKELfCWE4Xq0lhGEdnE8gBnKBBY05EbHJOGLA8ZcpC4WOA0JwLwdMqob2Lsj6N+WL0uwc76LySz5Rs/bYOSlt1UnM+k/OCWlOVfxDreEm/P082sLjODMsjiawi+bzxRRPK7/QtN9WLUCqAW/phKaFiw73an7hZKDBR4HOsEFDWOW/XuPLo+o3dG1Yu4RqhxXuWDte4DJ9tnhWw6/aWlYXSLCk9S33piozUGIatx7A4YwUdzVyjCNRImf+2s5MScPhGQ/Xz3Wlo5NQuwZNchySUkGEHeDw3XCHGH7imbDCfcNAIwDVhH3vNW0FuIILlg/o1LcfSog3tOeUybVCe2crO1mjp2XJgvyq2/kchCSRwuYXnsT0l7eRAjDT2MiObZiqA8HptxolXpWtZPa/xezK1sgo1M2iSzzGPFlbJCXYmZmwF4NXGSt1ezcPYl8XRGLLn76tE9xHlil5HQGvMezF8UQBGtJZAYdKbdFN/uj5BPQ8tD1eQgquUmLu1OvKrVwwH+mrIN71j/qwsrNQ0abQTkHM3jmYNSDqzoJUJAQhvMtjeNkZGMR1eO87xGtTeAAAA==";
// src/assets/editorial/sample-break-time-play.webp?url
var sample_break_time_play_default = "/v4/assets/sample-break-time-play-Dc0VCYZT.webp";
// src/assets/editorial/sample-campfire-tales-320.webp?url
var sample_campfire_tales_320_default = "/v4/assets/sample-campfire-tales-320-C17UiDx3.webp";
// src/assets/editorial/sample-campfire-tales.webp?url
var sample_campfire_tales_default = "/v4/assets/sample-campfire-tales-DTNG8Clp.webp";
// src/assets/editorial/sample-city-photo-walk-320.webp?url
var sample_city_photo_walk_320_default = "/v4/assets/sample-city-photo-walk-320-yRNzIJpO.webp";
// src/assets/editorial/sample-city-photo-walk.webp?url
var sample_city_photo_walk_default = "/v4/assets/sample-city-photo-walk-7gJahUKE.webp";
// src/assets/editorial/sample-community-map-workshop-320.webp?url
var sample_community_map_workshop_320_default = "/v4/assets/sample-community-map-workshop-320-Cn4E_myu.webp";
// src/assets/editorial/sample-community-map-workshop.webp?url
var sample_community_map_workshop_default = "/v4/assets/sample-community-map-workshop-D-qNuYqy.webp";
// src/assets/editorial/sample-controller-comfort-320.webp?url
var sample_controller_comfort_320_default = "/v4/assets/sample-controller-comfort-320-CPkOOvP9.webp";
// src/assets/editorial/sample-controller-comfort.webp?url
var sample_controller_comfort_default = "/v4/assets/sample-controller-comfort-CUt-7RyD.webp";
// src/assets/editorial/sample-friends-game-night-320.webp?url
var sample_friends_game_night_320_default = "/v4/assets/sample-friends-game-night-320-C0dQKBgx.webp";
// src/assets/editorial/sample-friends-game-night.webp?url
var sample_friends_game_night_default = "/v4/assets/sample-friends-game-night-BrJpWwT-.webp";
// src/assets/editorial/sample-holiday-game-list-320.webp?url
var sample_holiday_game_list_320_default = "/v4/assets/sample-holiday-game-list-320-Csoaqd6V.webp";
// src/assets/editorial/sample-holiday-game-list.webp?url
var sample_holiday_game_list_default = "/v4/assets/sample-holiday-game-list-Dw7u586G.webp";
// src/assets/editorial/sample-lantern-trail-320.webp?url
var sample_lantern_trail_320_default = "/v4/assets/sample-lantern-trail-320-wNet5PAl.webp";
// src/assets/editorial/sample-lantern-trail.webp?url
var sample_lantern_trail_default = "/v4/assets/sample-lantern-trail-BWCqIe3Y.webp";
// src/assets/editorial/sample-meteor-pair-drills-320.webp?url
var sample_meteor_pair_drills_320_default = "/v4/assets/sample-meteor-pair-drills-320-6mRZSacI.webp";
// src/assets/editorial/sample-meteor-pair-drills.webp?url
var sample_meteor_pair_drills_default = "/v4/assets/sample-meteor-pair-drills-C-qnvU5U.webp";
// src/assets/editorial/sample-new-season-budget-320.webp?url
var sample_new_season_budget_320_default = "/v4/assets/sample-new-season-budget-320-Bw4VZGNi.webp";
// src/assets/editorial/sample-new-season-budget.webp?url
var sample_new_season_budget_default = "/v4/assets/sample-new-season-budget-BT9896T8.webp";
// src/assets/editorial/sample-northern-relay-320.webp?url
var sample_northern_relay_320_default = "/v4/assets/sample-northern-relay-320-WiaAFwKi.webp";
// src/assets/editorial/sample-northern-relay.webp?url
var sample_northern_relay_default = "/v4/assets/sample-northern-relay-B-RlnBua.webp";
// src/assets/editorial/sample-photo-mode-in-blue-hour-320.webp?url
var sample_photo_mode_in_blue_hour_320_default = "/v4/assets/sample-photo-mode-in-blue-hour-320-BNwRXNwI.webp";
// src/assets/editorial/sample-photo-mode-in-blue-hour.webp?url
var sample_photo_mode_in_blue_hour_default = "/v4/assets/sample-photo-mode-in-blue-hour-CPfj1sS8.webp";
// src/assets/editorial/sample-rainy-day-arcade-320.webp?url
var sample_rainy_day_arcade_320_default = "/v4/assets/sample-rainy-day-arcade-320-2wFmWPyL.webp";
// src/assets/editorial/sample-rainy-day-arcade.webp?url
var sample_rainy_day_arcade_default = "/v4/assets/sample-rainy-day-arcade-b_leuXNT.webp";
// src/assets/editorial/sample-reef-signal-hunt-320.webp?url
var sample_reef_signal_hunt_320_default = "/v4/assets/sample-reef-signal-hunt-320-kyZvpkpN.webp";
// src/assets/editorial/sample-reef-signal-hunt.webp?url
var sample_reef_signal_hunt_default = "/v4/assets/sample-reef-signal-hunt-CIP8cTGM.webp";
// src/assets/editorial/sample-reviewing-a-close-match-320.webp?url
var sample_reviewing_a_close_match_320_default = "/v4/assets/sample-reviewing-a-close-match-320-bqXdQ_9E.webp";
// src/assets/editorial/sample-reviewing-a-close-match.webp?url
var sample_reviewing_a_close_match_default = "/v4/assets/sample-reviewing-a-close-match-CeGcradi.webp";
// src/assets/editorial/sample-skin-cloud-trail-320.webp?url
var sample_skin_cloud_trail_320_default = "/v4/assets/sample-skin-cloud-trail-320-DC-Yg9A8.webp";
// src/assets/editorial/sample-skin-cloud-trail.webp?url
var sample_skin_cloud_trail_default = "/v4/assets/sample-skin-cloud-trail-CnxRD4nq.webp";
// src/assets/editorial/sample-skin-comet-pilot-320.webp?url
var sample_skin_comet_pilot_320_default = "data:image/webp;base64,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";
// src/assets/editorial/sample-skin-comet-pilot.webp?url
var sample_skin_comet_pilot_default = "/v4/assets/sample-skin-comet-pilot-DWRkI5ho.webp";
// src/assets/editorial/sample-skin-copper-diver-320.webp?url
var sample_skin_copper_diver_320_default = "/v4/assets/sample-skin-copper-diver-320-XFhdbuAV.webp";
// src/assets/editorial/sample-skin-copper-diver.webp?url
var sample_skin_copper_diver_default = "/v4/assets/sample-skin-copper-diver-C9AONFZh.webp";
// src/assets/editorial/sample-skin-lantern-patrol-320.webp?url
var sample_skin_lantern_patrol_320_default = "/v4/assets/sample-skin-lantern-patrol-320-CIKbeQmM.webp";
// src/assets/editorial/sample-skin-lantern-patrol.webp?url
var sample_skin_lantern_patrol_default = "/v4/assets/sample-skin-lantern-patrol-KVxL-EuB.webp";
// src/assets/editorial/sample-skin-rain-kite-320.webp?url
var sample_skin_rain_kite_320_default = "/v4/assets/sample-skin-rain-kite-320-LxTe9S8u.webp";
// src/assets/editorial/sample-skin-rain-kite.webp?url
var sample_skin_rain_kite_default = "/v4/assets/sample-skin-rain-kite-DR04EYIY.webp";
// src/assets/editorial/sample-skin-station-dusk-320.webp?url
var sample_skin_station_dusk_320_default = "/v4/assets/sample-skin-station-dusk-320-TU8HZ-Ss.webp";
// src/assets/editorial/sample-skin-station-dusk.webp?url
var sample_skin_station_dusk_default = "/v4/assets/sample-skin-station-dusk-fHcvzpWB.webp";
// src/assets/editorial/sample-strategy-after-a-patch-320.webp?url
var sample_strategy_after_a_patch_320_default = "/v4/assets/sample-strategy-after-a-patch-320-0os0RvbS.webp";
// src/assets/editorial/sample-strategy-after-a-patch.webp?url
var sample_strategy_after_a_patch_default = "/v4/assets/sample-strategy-after-a-patch-ClQv36mq.webp";
// src/assets/editorial/sample-team-voice-etiquette-320.webp?url
var sample_team_voice_etiquette_320_default = "/v4/assets/sample-team-voice-etiquette-320-CyI-A1Tu.webp";
// src/assets/editorial/sample-team-voice-etiquette.webp?url
var sample_team_voice_etiquette_default = "/v4/assets/sample-team-voice-etiquette-CyZosu_P.webp";
// src/assets/editorial/sample-weekend-savings-320.webp?url
var sample_weekend_savings_320_default = "/v4/assets/sample-weekend-savings-320-CdpNYa1i.webp";
// src/assets/editorial/sample-weekend-savings.webp?url
var sample_weekend_savings_default = "/v4/assets/sample-weekend-savings-DieAGgIz.webp";
// src/components/EditorialSample.vue?vue&type=script&setup=true&lang.ts
var EditorialSample_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "EditorialSample",
	__ssrInlineRender: true,
	props: {
		cover: { type: Boolean },
		slug: {}
	},
	setup(__props) {
		const photos = /* #__PURE__ */ Object.assign({
			"../assets/editorial/sample-break-time-play-320.webp": sample_break_time_play_320_default,
			"../assets/editorial/sample-break-time-play.webp": sample_break_time_play_default,
			"../assets/editorial/sample-campfire-tales-320.webp": sample_campfire_tales_320_default,
			"../assets/editorial/sample-campfire-tales.webp": sample_campfire_tales_default,
			"../assets/editorial/sample-city-photo-walk-320.webp": sample_city_photo_walk_320_default,
			"../assets/editorial/sample-city-photo-walk.webp": sample_city_photo_walk_default,
			"../assets/editorial/sample-community-map-workshop-320.webp": sample_community_map_workshop_320_default,
			"../assets/editorial/sample-community-map-workshop.webp": sample_community_map_workshop_default,
			"../assets/editorial/sample-controller-comfort-320.webp": sample_controller_comfort_320_default,
			"../assets/editorial/sample-controller-comfort.webp": sample_controller_comfort_default,
			"../assets/editorial/sample-friends-game-night-320.webp": sample_friends_game_night_320_default,
			"../assets/editorial/sample-friends-game-night.webp": sample_friends_game_night_default,
			"../assets/editorial/sample-holiday-game-list-320.webp": sample_holiday_game_list_320_default,
			"../assets/editorial/sample-holiday-game-list.webp": sample_holiday_game_list_default,
			"../assets/editorial/sample-lantern-trail-320.webp": sample_lantern_trail_320_default,
			"../assets/editorial/sample-lantern-trail.webp": sample_lantern_trail_default,
			"../assets/editorial/sample-meteor-pair-drills-320.webp": sample_meteor_pair_drills_320_default,
			"../assets/editorial/sample-meteor-pair-drills.webp": sample_meteor_pair_drills_default,
			"../assets/editorial/sample-new-season-budget-320.webp": sample_new_season_budget_320_default,
			"../assets/editorial/sample-new-season-budget.webp": sample_new_season_budget_default,
			"../assets/editorial/sample-northern-relay-320.webp": sample_northern_relay_320_default,
			"../assets/editorial/sample-northern-relay.webp": sample_northern_relay_default,
			"../assets/editorial/sample-photo-mode-in-blue-hour-320.webp": sample_photo_mode_in_blue_hour_320_default,
			"../assets/editorial/sample-photo-mode-in-blue-hour.webp": sample_photo_mode_in_blue_hour_default,
			"../assets/editorial/sample-rainy-day-arcade-320.webp": sample_rainy_day_arcade_320_default,
			"../assets/editorial/sample-rainy-day-arcade.webp": sample_rainy_day_arcade_default,
			"../assets/editorial/sample-reef-signal-hunt-320.webp": sample_reef_signal_hunt_320_default,
			"../assets/editorial/sample-reef-signal-hunt.webp": sample_reef_signal_hunt_default,
			"../assets/editorial/sample-reviewing-a-close-match-320.webp": sample_reviewing_a_close_match_320_default,
			"../assets/editorial/sample-reviewing-a-close-match.webp": sample_reviewing_a_close_match_default,
			"../assets/editorial/sample-skin-cloud-trail-320.webp": sample_skin_cloud_trail_320_default,
			"../assets/editorial/sample-skin-cloud-trail.webp": sample_skin_cloud_trail_default,
			"../assets/editorial/sample-skin-comet-pilot-320.webp": sample_skin_comet_pilot_320_default,
			"../assets/editorial/sample-skin-comet-pilot.webp": sample_skin_comet_pilot_default,
			"../assets/editorial/sample-skin-copper-diver-320.webp": sample_skin_copper_diver_320_default,
			"../assets/editorial/sample-skin-copper-diver.webp": sample_skin_copper_diver_default,
			"../assets/editorial/sample-skin-lantern-patrol-320.webp": sample_skin_lantern_patrol_320_default,
			"../assets/editorial/sample-skin-lantern-patrol.webp": sample_skin_lantern_patrol_default,
			"../assets/editorial/sample-skin-rain-kite-320.webp": sample_skin_rain_kite_320_default,
			"../assets/editorial/sample-skin-rain-kite.webp": sample_skin_rain_kite_default,
			"../assets/editorial/sample-skin-station-dusk-320.webp": sample_skin_station_dusk_320_default,
			"../assets/editorial/sample-skin-station-dusk.webp": sample_skin_station_dusk_default,
			"../assets/editorial/sample-strategy-after-a-patch-320.webp": sample_strategy_after_a_patch_320_default,
			"../assets/editorial/sample-strategy-after-a-patch.webp": sample_strategy_after_a_patch_default,
			"../assets/editorial/sample-team-voice-etiquette-320.webp": sample_team_voice_etiquette_320_default,
			"../assets/editorial/sample-team-voice-etiquette.webp": sample_team_voice_etiquette_default,
			"../assets/editorial/sample-weekend-savings-320.webp": sample_weekend_savings_320_default,
			"../assets/editorial/sample-weekend-savings.webp": sample_weekend_savings_default
		});
		const props = __props;
		const { locale } = useI18n();
		const source = computed(() => photos["../assets/editorial/" + props.slug + ".webp"]);
		const small = computed(() => photos["../assets/editorial/" + props.slug + "-320.webp"]);
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<div${ssrRenderAttrs(mergeProps({ class: ["editorial-sample", { "editorial-sample-cover": __props.cover }] }, _attrs))} data-v-97083aa2>`);
			if (source.value && small.value) _push(`<img${ssrRenderAttr("src", source.value)}${ssrRenderAttr("srcset", small.value + " 320w, " + source.value + " 640w")} sizes="auto, (max-width: 640px) 95vw, 400px" width="640" height="360" loading="lazy" decoding="async" alt="" data-v-97083aa2>`);
			else _push(`<div class="editorial-sample-art" aria-hidden="true" data-v-97083aa2><span data-v-97083aa2></span><span data-v-97083aa2></span><span data-v-97083aa2></span></div>`);
			_push(`<span data-v-97083aa2>${ssrInterpolate(unref(sampleLabel)(unref(locale)))}</span></div>`);
		};
	}
});
// src/components/EditorialSample.vue
var _sfc_setup$9 = EditorialSample_vue_vue_type_script_setup_true_lang_default.setup;
EditorialSample_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/EditorialSample.vue");
	return _sfc_setup$9 ? _sfc_setup$9(props, ctx) : void 0;
};
var EditorialSample_default = /*#__PURE__*/ _plugin_vue_export_helper_default(EditorialSample_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-97083aa2"]]);
// src/components/MediaCover.vue?vue&type=script&setup=true&lang.ts
var MediaCover_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "MediaCover",
	__ssrInlineRender: true,
	props: {
		src: {},
		title: {},
		alt: {},
		kind: {},
		credit: {},
		contain: { type: Boolean },
		variant: {},
		sizes: {},
		compactMissing: { type: Boolean },
		gameId: {},
		gameArtRole: {}
	},
	setup(__props) {
		const props = __props;
		const imageMode = ref("responsive");
		const hasImage = computed(() => !!props.src && imageMode.value !== "unavailable");
		const imageStatus = computed(() => props.compactMissing && props.variant === "game" && !hasImage.value || imageMode.value === "unavailable" ? "unavailable" : "pending");
		const statusKey = computed(() => imageStatus.value === "unavailable" ? "realContent.imageUnavailable" : "realContent.imagePending");
		const srcset = computed(() => {
			if (!props.src || imageMode.value !== "responsive") return void 0;
			const match = props.src.match(/^(\/v4\/assets\/game-media\/[a-f0-9]{64})-([1-9][0-9]{0,2})\.webp$/);
			if (!match) return void 0;
			const maxWidth = Number(match[2]);
			if (maxWidth <= 160 || maxWidth > 960) return void 0;
			return [...[
				160,
				320,
				640
			].filter((width) => width < maxWidth), maxWidth].map((width) => `${match[1]}-${width}.webp ${width}w`).join(", ");
		});
		watch(() => props.src, () => {
			imageMode.value = "responsive";
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<div${ssrRenderAttrs(mergeProps({ class: ["media-cover", {
				"media-cover--game": __props.variant === "game",
				"media-cover--banner": __props.variant === "banner",
				"media-cover--compact": __props.compactMissing && !hasImage.value
			}] }, _attrs))} data-v-5b46c9cd><div class="media-cover-frame" data-v-5b46c9cd>`);
			if (hasImage.value) _push(`<img${ssrRenderAttr("src", __props.src || void 0)}${ssrRenderAttr("srcset", srcset.value)}${ssrRenderAttr("sizes", srcset.value ? __props.sizes || "auto, 100vw" : void 0)}${ssrRenderAttr("alt", __props.alt || __props.title)}${ssrRenderAttr("data-game-id", __props.gameId)}${ssrRenderAttr("data-game-art-role", __props.gameArtRole)} class="${ssrRenderClass([{ "asset-contain": __props.contain || __props.variant }, "media-cover-image"])}" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-v-5b46c9cd>`);
			else _push(`<div class="cover-placeholder" role="img"${ssrRenderAttr("aria-label", __props.title + ": " + _ctx.$t(statusKey.value))}${ssrRenderAttr("data-image-status", imageStatus.value)} data-v-5b46c9cd><small class="cover-status" data-v-5b46c9cd>${ssrInterpolate(_ctx.$t(statusKey.value))}</small></div>`);
			if (__props.kind && (!__props.compactMissing || hasImage.value)) _push(`<span class="cover-kind" data-v-5b46c9cd>${ssrInterpolate(__props.kind)}</span>`);
			else _push(`<!---->`);
			_push(`</div>`);
			if (hasImage.value && __props.credit) _push(`<small class="media-cover-credit" data-v-5b46c9cd>${ssrInterpolate(__props.credit)}</small>`);
			else _push(`<!---->`);
			_push(`</div>`);
		};
	}
});
// src/components/MediaCover.vue
var _sfc_setup$8 = MediaCover_vue_vue_type_script_setup_true_lang_default.setup;
MediaCover_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/MediaCover.vue");
	return _sfc_setup$8 ? _sfc_setup$8(props, ctx) : void 0;
};
var MediaCover_default = /*#__PURE__*/ _plugin_vue_export_helper_default(MediaCover_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-5b46c9cd"]]);
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/shared/disabledAttr.js
/**
* Whether `disabled: false` can be dropped on this tag: a plain element without the property would
* render `disabled="false"`. A custom element (its name has a `-`) may declare `disabled` with a
* default of `true`, so it keeps `false`, like a component.
*/
function isPlainTag(tag) {
	return typeof tag === "string" && !tag.includes("-");
}
var NATIVE_DISABLED_TAGS = [
	"button",
	"input",
	"select",
	"textarea",
	"fieldset",
	"option",
	"optgroup"
];
/**
* The `aria-disabled` to add to an element rendered with the native `disabled` attribute. Only form
* controls support `disabled`, so on any other plain tag (`div`, `span`, `a`, …) the disabled state is
* only exposed with `aria-disabled="true"`. Returns `undefined` when the element isn't disabled, is a
* native control, a component or a custom element, or already has an `aria-disabled` (pass `null` to
* opt out). `Primitive` and `Slot` call it with the element they render.
*/
function ariaDisabledAttr(tag, props) {
	const disabled = props.disabled;
	return disabled != null && disabled !== false && props["aria-disabled"] === void 0 && props.ariaDisabled === void 0 && isPlainTag(tag) && tag !== "template" && !NATIVE_DISABLED_TAGS.includes(tag) ? "true" : void 0;
}
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/shared/renderSlotFragments.js
function renderSlotFragments(children) {
	if (!children) return [];
	return children.flatMap((child) => {
		if (child.type === Fragment) return renderSlotFragments(child.children);
		return [child];
	});
}
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/Primitive/Slot.js
/**
* The `asChild` render: merges `attrs` into the first non-comment node of the default slot and
* returns the slot's nodes. `Slot` and an `asChild` `Primitive` both render through it, so an
* `asChild` part costs one component instance, not two.
*/
function renderSlotChild(attrs, slots) {
	if (!slots.default) return null;
	const children = renderSlotFragments(slots.default());
	const firstNonCommentChildrenIndex = children.findIndex((child) => child.type !== Comment);
	if (firstNonCommentChildrenIndex === -1) return children;
	const firstNonCommentChildren = children[firstNonCommentChildrenIndex];
	const mergedProps = firstNonCommentChildren.props ? mergeProps(attrs, firstNonCommentChildren.props) : attrs;
	if (mergedProps !== attrs) delete mergedProps.ref;
	const cloned = cloneVNode({
		...firstNonCommentChildren,
		props: {}
	}, mergedProps);
	if (cloned.props.disabled === false && isPlainTag(cloned.type)) cloned.props.disabled = void 0;
	const ariaDisabled = ariaDisabledAttr(cloned.type, cloned.props);
	if (ariaDisabled) cloned.props["aria-disabled"] = ariaDisabled;
	if (children.length === 1) return cloned;
	children[firstNonCommentChildrenIndex] = cloned;
	return children;
}
// node_modules/.pnpm/reka-ui@2.12.0_vue@3.5.47_typescript@5.9.3_/node_modules/reka-ui/dist/Primitive/Primitive.js
var SELF_CLOSING_TAGS = [
	"area",
	"img",
	"input"
];
function hasTemplate(value) {
	return !!value && typeof value === "object" && (!!value.template || hasTemplate(value.extends) || Array.isArray(value.mixins) && value.mixins.some(hasTemplate));
}
function isTemplateObject(value) {
	if (!value || typeof value !== "object") return false;
	const component = value;
	if (typeof component.render === "function" || typeof component.ssrRender === "function" || typeof component.setup === "function") return false;
	if ((component.__v_isVNode || component.__isTeleport || component.__isSuspense || component.__isKeepAlive || Object.hasOwn(component, "__v_raw")) && !Object.values(component).some((item) => typeof item === "function")) return true;
	return hasTemplate(component);
}
var TAG_NAME = /^[a-z][\w.-]*$/i;
var BLOCKED_TAG = /^(?:script|iframe|frame|frameset|object|embed|applet|base|link|meta|noscript)$/i;
var CUSTOM_ELEMENT_ONLY_CHAR = /[_.]/;
function isSafeTag(value) {
	if (!TAG_NAME.test(value) || BLOCKED_TAG.test(value)) return false;
	return value.includes("-") || !CUSTOM_ELEMENT_ONLY_CHAR.test(value);
}
function isUnsafeAs(value) {
	return typeof value === "string" ? !isSafeTag(value) : isTemplateObject(value);
}
var warnedTags;
var warnedObjects;
function warnUnsafeAs(value) {
	if (typeof value === "string") {
		warnedTags ??= /* @__PURE__ */ new Set();
		if (warnedTags.has(value)) return;
		warnedTags.add(value);
		console.warn(`[Reka UI] Primitive: ignored unsafe \`as\` value ${JSON.stringify(value)} and rendered a \`div\` instead. Use a plain tag name that doesn't run or load code (not \`script\`, \`iframe\`, \`object\`, …).`);
	} else if (value && typeof value === "object") {
		warnedObjects ??= /* @__PURE__ */ new WeakSet();
		if (warnedObjects.has(value)) return;
		warnedObjects.add(value);
		console.warn("[Reka UI] Primitive: ignored an `as` object without its own `render` or `setup` function (a template-only object, a VNode or a built-in) and rendered a `div` instead. Pass a compiled component.", value);
	}
}
var Primitive = /*#__PURE__*/ defineComponent({
	name: "Primitive",
	inheritAttrs: false,
	props: {
		asChild: {
			type: Boolean,
			default: false
		},
		as: {
			type: [String, Object],
			default: "div"
		}
	},
	setup(props) {
		const { attrs, slots } = getCurrentInstance$1();
		const rawProps = toRaw(props);
		const asTag = rawProps.asChild ? "template" : rawProps.as;
		if (typeof asTag === "string" && SELF_CLOSING_TAGS.includes(asTag)) return () => h(asTag, attrs);
		if (asTag !== "template") return () => {
			const unsafe = isUnsafeAs(rawProps.as);
			if (process.env.NODE_ENV !== "production" && unsafe) warnUnsafeAs(rawProps.as);
			const tag = unsafe ? "div" : rawProps.as;
			const ariaDisabled = ariaDisabledAttr(tag, attrs);
			return h(tag, ariaDisabled ? {
				...attrs,
				"aria-disabled": ariaDisabled
			} : attrs, { default: slots.default });
		};
		return () => renderSlotChild(attrs, slots);
	}
});
// src/components/ui/button/Button.vue?vue&type=script&setup=true&lang.ts
var Button_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "Button",
	__ssrInlineRender: true,
	props: {
		variant: {},
		size: {},
		class: { type: [
			Boolean,
			null,
			String,
			Object,
			Array
		] },
		asChild: { type: Boolean },
		as: {
			type: [
				String,
				Object,
				Function
			],
			default: "button"
		}
	},
	setup(__props) {
		const props = __props;
		return (_ctx, _push, _parent, _attrs) => {
			_push(ssrRenderComponent(unref(Primitive), mergeProps({
				"data-slot": "button",
				"data-variant": __props.variant,
				"data-size": __props.size,
				as: __props.as,
				"as-child": __props.asChild,
				class: unref(cn$1)(unref(buttonVariants)({
					variant: __props.variant,
					size: __props.size
				}), props.class)
			}, _attrs), {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) ssrRenderSlot(_ctx.$slots, "default", {}, null, _push, _parent, _scopeId);
					else return [renderSlot(_ctx.$slots, "default")];
				}),
				_: 3
			}, _parent));
		};
	}
});
// src/components/ui/button/Button.vue
var _sfc_setup$7 = Button_vue_vue_type_script_setup_true_lang_default.setup;
Button_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/ui/button/Button.vue");
	return _sfc_setup$7 ? _sfc_setup$7(props, ctx) : void 0;
};
var Button_default = Button_vue_vue_type_script_setup_true_lang_default;
// src/components/ui/button/index.ts
var buttonVariants = cva("inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive", {
	variants: {
		variant: {
			default: "bg-primary text-primary-foreground hover:bg-primary/90",
			destructive: "bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60",
			outline: "border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground dark:bg-input/30 dark:border-input dark:hover:bg-input/50",
			secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
			ghost: "hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50",
			link: "text-primary underline-offset-4 hover:underline"
		},
		size: {
			"default": "h-9 px-4 py-2 has-[>svg]:px-3",
			"xs": "h-6 gap-1 rounded-md px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
			"sm": "h-8 rounded-md gap-1.5 px-3 has-[>svg]:px-2.5",
			"lg": "h-10 rounded-md px-6 has-[>svg]:px-4",
			"icon": "size-9",
			"icon-xs": "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
			"icon-sm": "size-8",
			"icon-lg": "size-10"
		}
	},
	defaultVariants: {
		variant: "default",
		size: "default"
	}
});
// src/components/EmptyPanel.vue?vue&type=script&setup=true&lang.ts
var EmptyPanel_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "EmptyPanel",
	__ssrInlineRender: true,
	props: {
		title: {},
		description: {},
		to: {},
		action: {}
	},
	setup(__props) {
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<div${ssrRenderAttrs(mergeProps({ class: "empty-panel" }, _attrs))}>`);
			_push(ssrRenderComponent(unref(PackageOpen), {
				size: 32,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`<div><h3>${ssrInterpolate(__props.title)}</h3><p>${ssrInterpolate(__props.description)}</p></div>`);
			if (__props.to) _push(ssrRenderComponent(unref(Button_default), {
				"as-child": "",
				variant: "outline"
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(ssrRenderComponent(_component_LocaleLink, { to: __props.to }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(__props.action || _ctx.$t("emptyPanel.001"))}`);
							else return [createTextVNode(toDisplayString$1(__props.action || _ctx.$t("emptyPanel.001")), 1)];
						}),
						_: 1
					}, _parent, _scopeId));
					else return [createVNode(_component_LocaleLink, { to: __props.to }, {
						default: withCtx(() => [createTextVNode(toDisplayString$1(__props.action || _ctx.$t("emptyPanel.001")), 1)]),
						_: 1
					}, 8, ["to"])];
				}),
				_: 1
			}, _parent));
			else _push(`<!---->`);
			_push(`</div>`);
		};
	}
});
// src/components/EmptyPanel.vue
var _sfc_setup$6 = EmptyPanel_vue_vue_type_script_setup_true_lang_default.setup;
EmptyPanel_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/EmptyPanel.vue");
	return _sfc_setup$6 ? _sfc_setup$6(props, ctx) : void 0;
};
var EmptyPanel_default = EmptyPanel_vue_vue_type_script_setup_true_lang_default;
// src/components/ui/skeleton/Skeleton.vue?vue&type=script&setup=true&lang.ts
var Skeleton_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "Skeleton",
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
				"data-slot": "skeleton",
				class: unref(cn$1)("animate-pulse rounded-md bg-primary/10", props.class)
			}, _attrs))}></div>`);
		};
	}
});
// src/components/ui/skeleton/Skeleton.vue
var _sfc_setup$5 = Skeleton_vue_vue_type_script_setup_true_lang_default.setup;
Skeleton_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/ui/skeleton/Skeleton.vue");
	return _sfc_setup$5 ? _sfc_setup$5(props, ctx) : void 0;
};
var Skeleton_default = Skeleton_vue_vue_type_script_setup_true_lang_default;
// src/components/StorefrontSearch.vue?vue&type=script&setup=true&lang.ts
var StorefrontSearch_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "StorefrontSearch",
	__ssrInlineRender: true,
	props: {
		query: {},
		fallback: {},
		games: {},
		articles: {}
	},
	setup(__props) {
		const props = __props;
		const articleCovers = computed(() => new Map(props.articles?.map((article) => [article.slug, article])));
		const { locale, t } = useI18n();
		const route = useRoute();
		useRouter();
		const snapshot = usePublicData();
		const heading = useId();
		const page = computed(() => storefrontSearchPage(route.query.page));
		const invalidQuery = computed(() => [...props.query].length > 120);
		const request = computed(() => new URLSearchParams({
			q: props.query,
			locale: locale.value,
			page: String(page.value)
		}).toString());
		const reload = ref(0);
		const remote = shallowRef();
		const localResponse = computed(() => remote.value?.request === request.value ? remote.value : void 0);
		const serverResponse = computed(() => {
			const initial = snapshot.value?.storefront_search;
			return snapshot.value?.locale === locale.value && initial?.q === props.query && initial.page === page.value ? initial : void 0;
		});
		const result = computed(() => localResponse.value?.result ?? serverResponse.value?.result ?? void 0);
		const error = computed(() => invalidQuery.value ? t("validation.invalid") : localResponse.value ? localResponse.value.error : serverResponse.value?.result === null ? t("common.loadError") : void 0);
		const pending = computed(() => !result.value && !error.value);
		const kindLabel = {
			affiliate_gear: "common.marketGear",
			affiliate_membership: "common.marketMembership",
			game: "common.games",
			social: "common.services",
			product: "common.shop",
			news: "common.news",
			skin: "common.skins",
			event: "common.events",
			promotion: "common.promotions",
			help: "common.help",
			faq: "common.faq",
			package: "ui.package"
		};
		const items = computed(() => {
			if (result.value) return result.value.items.map((item) => ({
				cover: [
					"news",
					"skin",
					"event",
					"promotion"
				].includes(item.kind) && !item.is_sample ? articleCovers.value.get(item.ref) : void 0,
				isGame: item.kind === "game" || item.kind === "package",
				logo: gameSearchLogo(item, props.games),
				name: item.name,
				kind: t(kindLabel[item.kind]),
				to: item.route,
				is_sample: item.is_sample
			}));
			return pending.value && page.value === 1 ? props.fallback.map((item) => ({
				...item,
				cover: void 0,
				isGame: !!item.gameRef,
				logo: item.gameRef ? gameSearchLogo({
					kind: "game",
					ref: item.gameRef,
					name: item.name,
					route: item.to
				}, props.games) : void 0
			})) : [];
		});
		const pageCount = computed(() => result.value ? Math.max(1, Math.ceil(result.value.total / result.value.size)) : 1);
		const hasNext = computed(() => page.value < Math.min(pageCount.value, storefrontSearchPageLimit));
		function pageLink(target) {
			return {
				path: "/",
				query: {
					...route.query,
					page: target === 1 ? void 0 : String(target)
				},
				hash: route.hash
			};
		}
		onMounted(() => {
			watch([request, reload], async ([params], _previous, onCleanup) => {
				if (invalidQuery.value || serverResponse.value?.result) return;
				let active = true;
				onCleanup(() => {
					active = false;
				});
				remote.value = { request: params };
				try {
					const data = await api("market/search?" + params);
					if (active) remote.value = {
						request: params,
						result: data
					};
				} catch (failure) {
					if (active) remote.value = {
						request: params,
						error: failure.message || t("common.loadError")
					};
				}
			}, { immediate: true });
		});
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "surface storefront-search-results",
				"aria-labelledby": unref(heading),
				"aria-busy": pending.value
			}, _attrs))} data-v-a8f8c864><div class="section-heading" data-v-a8f8c864><h2${ssrRenderAttr("id", unref(heading))} data-v-a8f8c864>${ssrInterpolate(unref(t)("ui.searchResults"))} · ${ssrInterpolate(__props.query)}</h2><button type="button" data-v-a8f8c864>${ssrInterpolate(unref(t)("ui.clearSearch"))}</button></div>`);
			if (pending.value) _push(`<p role="status" data-v-a8f8c864>${ssrInterpolate(unref(t)("adminCenter.loading"))}</p>`);
			else if (error.value) {
				_push(`<p role="alert" data-v-a8f8c864>${ssrInterpolate(error.value)} `);
				if (!invalidQuery.value) _push(`<button type="button" data-v-a8f8c864>${ssrInterpolate(unref(t)("ui.retry"))}</button>`);
				else _push(`<!---->`);
				_push(`</p>`);
			} else if (!items.value.length) _push(`<p role="status" data-v-a8f8c864>${ssrInterpolate(unref(t)("ui.noResults"))}</p>`);
			else _push(`<!---->`);
			if (items.value.length) {
				_push(`<ul class="search-results" data-v-a8f8c864><!--[-->`);
				ssrRenderList(items.value, (item, index) => {
					_push(`<li data-v-a8f8c864>`);
					_push(ssrRenderComponent(_component_LocaleLink, { to: item.to }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								if (item.isGame) _push(ssrRenderComponent(OfficialGameLogo_default, {
									class: "search-cover",
									logo: item.logo,
									name: item.name,
									decorative: ""
								}, null, _parent, _scopeId));
								else if (item.cover?.image) _push(ssrRenderComponent(MediaCover_default, {
									class: "search-cover",
									src: item.cover.image,
									title: item.name,
									alt: item.cover.image_alt,
									variant: "game",
									sizes: "52px"
								}, null, _parent, _scopeId));
								else _push(`<!---->`);
								_push(`<div class="result-name" data-v-a8f8c864${_scopeId}>${ssrInterpolate(item.name)} `);
								if (item.is_sample) _push(`<small class="search-result-sample" data-v-a8f8c864${_scopeId}>${ssrInterpolate(unref(sampleLabel)(unref(locale)))}</small>`);
								else _push(`<!---->`);
								_push(`</div><span data-v-a8f8c864${_scopeId}>${ssrInterpolate(item.kind)} `);
								_push(ssrRenderComponent(unref(ArrowRight), {
									size: 14,
									"aria-hidden": "true"
								}, null, _parent, _scopeId));
								_push(`</span>`);
							} else return [
								item.isGame ? (openBlock(), createBlock(OfficialGameLogo_default, {
									key: 0,
									class: "search-cover",
									logo: item.logo,
									name: item.name,
									decorative: ""
								}, null, 8, ["logo", "name"])) : item.cover?.image ? (openBlock(), createBlock(MediaCover_default, {
									key: 1,
									class: "search-cover",
									src: item.cover.image,
									title: item.name,
									alt: item.cover.image_alt,
									variant: "game",
									sizes: "52px"
								}, null, 8, [
									"src",
									"title",
									"alt"
								])) : createCommentVNode("", true),
								createVNode("div", { class: "result-name" }, [createTextVNode(toDisplayString$1(item.name) + " ", 1), item.is_sample ? (openBlock(), createBlock("small", {
									key: 0,
									class: "search-result-sample"
								}, toDisplayString$1(unref(sampleLabel)(unref(locale))), 1)) : createCommentVNode("", true)]),
								createVNode("span", null, [createTextVNode(toDisplayString$1(item.kind) + " ", 1), createVNode(unref(ArrowRight), {
									size: 14,
									"aria-hidden": "true"
								})])
							];
						}),
						_: 2
					}, _parent));
					_push(`</li>`);
				});
				_push(`<!--]--></ul>`);
			} else _push(`<!---->`);
			if (result.value && (page.value > 1 || hasNext.value)) {
				_push(`<nav class="search-pages"${ssrRenderAttr("aria-label", unref(t)("ui.searchResults"))} data-v-a8f8c864>`);
				if (page.value > 1) _push(ssrRenderComponent(_component_LocaleLink, {
					to: pageLink(Math.min(page.value - 1, pageCount.value)),
					"aria-current-value": "false"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(t)("adminCenter.previous"))}`);
						else return [createTextVNode(toDisplayString$1(unref(t)("adminCenter.previous")), 1)];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				if (page.value <= pageCount.value) _push(`<span aria-current="page" data-v-a8f8c864>${ssrInterpolate(page.value)} / ${ssrInterpolate(pageCount.value)}</span>`);
				else _push(`<!---->`);
				if (hasNext.value) _push(ssrRenderComponent(_component_LocaleLink, {
					to: pageLink(page.value + 1),
					"aria-current-value": "false"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(t)("adminCenter.next"))}`);
						else return [createTextVNode(toDisplayString$1(unref(t)("adminCenter.next")), 1)];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				_push(`</nav>`);
			} else _push(`<!---->`);
			_push(`</section>`);
		};
	}
});
// src/components/StorefrontSearch.vue
var _sfc_setup$4 = StorefrontSearch_vue_vue_type_script_setup_true_lang_default.setup;
StorefrontSearch_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/StorefrontSearch.vue");
	return _sfc_setup$4 ? _sfc_setup$4(props, ctx) : void 0;
};
var StorefrontSearch_default = /*#__PURE__*/ _plugin_vue_export_helper_default(StorefrontSearch_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-a8f8c864"]]);
// src/components/HomepageMarketCards.vue?vue&type=script&setup=true&lang.ts
var HomepageMarketCards_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "HomepageMarketCards",
	__ssrInlineRender: true,
	props: { preview: { type: Boolean } },
	setup(__props) {
		const props = __props;
		const previewMarkets = [
			"/preview/games",
			"/preview/social",
			"/preview/accounts",
			"/preview/gear",
			"/preview/memberships"
		];
		const visibleMarkets = computed(() => marketNavigation.map((market, index) => ({
			...market,
			target: props.preview ? previewMarkets[index] : market.href
		})).filter(({ href }) => props.preview || websiteSettings.value.markets[marketSettingByHref[href]]));
		return (_ctx, _push, _parent, _attrs) => {
			if (visibleMarkets.value.length) {
				_push(`<nav${ssrRenderAttrs(mergeProps({
					class: "market-nav-grid homepage-market-navigation",
					"aria-label": _ctx.$t("ui.mainNavigation")
				}, _attrs))} data-v-c5c8fc8e><!--[-->`);
				ssrRenderList(visibleMarkets.value, (item) => {
					_push(ssrRenderComponent(LocaleLink_default, {
						key: item.href,
						class: "market-nav-card",
						to: item.target
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								_push(`<span class="market-nav-icon" data-v-c5c8fc8e${_scopeId}>`);
								ssrRenderVNode(_push, createVNode(resolveDynamicComponent(item.icon), { "aria-hidden": "true" }, null), _parent, _scopeId);
								_push(`</span><span class="market-nav-label" data-v-c5c8fc8e${_scopeId}>${ssrInterpolate(_ctx.$t(`${item.group}.${item.label}`))}</span>`);
							} else return [createVNode("span", { class: "market-nav-icon" }, [(openBlock(), createBlock(resolveDynamicComponent(item.icon), { "aria-hidden": "true" }))]), createVNode("span", { class: "market-nav-label" }, toDisplayString$1(_ctx.$t(`${item.group}.${item.label}`)), 1)];
						}),
						_: 2
					}, _parent));
				});
				_push(`<!--]--></nav>`);
			} else _push(`<!---->`);
		};
	}
});
// src/components/HomepageMarketCards.vue
var _sfc_setup$3 = HomepageMarketCards_vue_vue_type_script_setup_true_lang_default.setup;
HomepageMarketCards_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/HomepageMarketCards.vue");
	return _sfc_setup$3 ? _sfc_setup$3(props, ctx) : void 0;
};
var HomepageMarketCards_default = /*#__PURE__*/ _plugin_vue_export_helper_default(HomepageMarketCards_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-c5c8fc8e"]]);
// src/assets/homepage/socialone-gaming-hero.webp
var socialone_gaming_hero_default = "/v4/assets/socialone-gaming-hero-C9ycGOBy.webp";
// src/components/HomepageHero.vue?vue&type=script&setup=true&lang.ts
var HomepageHero_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "HomepageHero",
	__ssrInlineRender: true,
	props: {
		image: {},
		subtitle: {}
	},
	setup(__props) {
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "homepage-hero",
				"data-hero-layout": "responsive",
				"aria-labelledby": "homepage-title"
			}, _attrs))} data-v-eeb8501c><img class="hero-artwork"${ssrRenderAttr("src", __props.image || unref(socialone_gaming_hero_default))} width="1536" height="1024" alt="" fetchpriority="high" data-v-eeb8501c><div class="homepage-hero-copy" data-v-eeb8501c><h1 id="homepage-title" data-v-eeb8501c>`);
			ssrRenderSlot(_ctx.$slots, "default", {}, null, _push, _parent, "data-v-eeb8501c-s");
			_push(`</h1>`);
			if (__props.subtitle) _push(`<p data-v-eeb8501c>${ssrInterpolate(__props.subtitle)}</p>`);
			else _push(`<!---->`);
			_push(`<div class="homepage-hero-actions" data-v-eeb8501c>`);
			ssrRenderSlot(_ctx.$slots, "actions", {}, null, _push, _parent, "data-v-eeb8501c-s");
			_push(`</div>`);
			ssrRenderSlot(_ctx.$slots, "note", {}, null, _push, _parent, "data-v-eeb8501c-s");
			_push(`</div></section>`);
		};
	}
});
// src/components/HomepageHero.vue
var _sfc_setup$2 = HomepageHero_vue_vue_type_script_setup_true_lang_default.setup;
HomepageHero_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/HomepageHero.vue");
	return _sfc_setup$2 ? _sfc_setup$2(props, ctx) : void 0;
};
var HomepageHero_default = /*#__PURE__*/ _plugin_vue_export_helper_default(HomepageHero_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-eeb8501c"]]);
// src/assets/homepage/line-brand-icon.png
var line_brand_icon_default = "/v4/assets/line-brand-icon-BNVuasFE.png";
// src/assets/preview-atlas/headphones.jpg
var headphones_default = "/v4/assets/headphones-Cx-CaIgV.jpg";
// src/assets/classifieds/m03-hero.jpg
var m03_hero_default = "/v4/assets/m03-hero-CA7dGsdv.jpg";
// src/assets/membership/hbo-max.webp
var hbo_max_default = "/v4/assets/hbo-max-DX8ggtIf.webp";
// src/assets/membership/netflix.webp
var netflix_default = "data:image/webp;base64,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";
// src/assets/membership/youtube.webp
var youtube_default = "data:image/webp;base64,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";
// src/assets/membership/disney-plus.webp
var disney_plus_default = "data:image/webp;base64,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";
// src/assets/membership/chatgpt.webp
var chatgpt_default = "data:image/webp;base64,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";
// src/assets/membership/gemini.webp
var gemini_default = "/v4/assets/gemini-DKpdsaly.webp";
// src/assets/membership/notion.webp
var notion_default = "/v4/assets/notion-DU_oUTcE.webp";
// src/assets/membership/figma.webp
var figma_default = "data:image/webp;base64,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";
// src/assets/membership/spotify.webp
var spotify_default = "data:image/webp;base64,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";
// src/assets/membership/dropbox.webp
var dropbox_default = "data:image/webp;base64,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";
// src/services/membership-workspace.ts
var language = (th, en) => ({
	th,
	en
});
var workspaceCategories = [
	{
		id: "streaming",
		label: language("สตรีมมิง", "Streaming")
	},
	{
		id: "ai",
		label: language("AI", "AI")
	},
	{
		id: "productivity",
		label: language("ทำงาน", "Productivity")
	},
	{
		id: "creative",
		label: language("งานสร้างสรรค์", "Creative Tools")
	},
	{
		id: "digital",
		label: language("บริการดิจิทัล", "Digital Services")
	}
];
var month = language("รายเดือน", "Monthly");
var days30 = language("30 วัน", "30 days");
var year = language("รายปี", "Yearly");
var workspacePlatforms = [
	{
		id: "hbo-max",
		name: "HBO Max",
		category: "streaming",
		logo: hbo_max_default,
		destination: "https://www.hbomax.com/th/th",
		plans: [
			{
				id: "hbo-4k",
				title: "HBO Max 4K",
				duration: days30,
				feature: language("ภาพ 4K UHD · โปรไฟล์ส่วนตัว", "4K UHD · Personal profile"),
				price: 99,
				regularPrice: 299
			},
			{
				id: "hbo-hd",
				title: "HBO Max HD",
				duration: days30,
				feature: language("ภาพ Full HD · ดูบนอุปกรณ์ที่รองรับ", "Full HD · Supported devices"),
				price: 59,
				regularPrice: 199
			},
			{
				id: "hbo-monthly",
				title: "HBO Max Standard",
				duration: month,
				feature: language("เลือกดูซีรีส์และภาพยนตร์", "Film and series library"),
				price: 149,
				regularPrice: 199
			},
			{
				id: "hbo-yearly",
				title: "HBO Max Premium",
				duration: year,
				feature: language("ภาพ 4K · เหมาะกับการใช้งานต่อเนื่อง", "4K · Designed for ongoing viewing"),
				price: 1450
			}
		]
	},
	{
		id: "netflix",
		name: "Netflix",
		category: "streaming",
		logo: netflix_default,
		destination: "https://help.netflix.com/th/node/24926",
		plans: [{
			id: "netflix-standard",
			title: "Netflix Standard",
			duration: month,
			feature: language("ภาพ Full HD · ภาพยนตร์และซีรีส์", "Full HD · Movies and series"),
			price: 179,
			regularPrice: 219
		}, {
			id: "netflix-premium",
			title: "Netflix Premium",
			duration: month,
			feature: language("ภาพ 4K UHD · โปรไฟล์ส่วนตัว", "4K UHD · Personal profile"),
			price: 289
		}]
	},
	{
		id: "youtube",
		name: "YouTube",
		category: "streaming",
		logo: youtube_default,
		destination: "https://www.youtube.com/premium",
		plans: [{
			id: "youtube-premium",
			title: "YouTube Premium",
			duration: month,
			feature: language("ดูวิดีโอแบบไม่มีโฆษณา", "Ad-free videos"),
			price: 129
		}, {
			id: "youtube-music",
			title: "YouTube Music Premium",
			duration: month,
			feature: language("เล่นเพลงเบื้องหลังบนอุปกรณ์ที่รองรับ", "Background music on supported devices"),
			price: 99
		}]
	},
	{
		id: "disney-plus",
		name: "Disney+",
		category: "streaming",
		logo: disney_plus_default,
		destination: "https://www.disneyplus.com/",
		plans: [{
			id: "disney-monthly",
			title: "Disney+ Monthly",
			duration: month,
			feature: language("รวมภาพยนตร์และซีรีส์สำหรับครอบครัว", "Film and family series library"),
			price: 159
		}, {
			id: "disney-yearly",
			title: "Disney+ Annual",
			duration: year,
			feature: language("รูปแบบสมาชิกระยะ 12 เดือน", "Twelve-month membership format"),
			price: 1459
		}]
	},
	{
		id: "chatgpt",
		name: "ChatGPT",
		category: "ai",
		logo: chatgpt_default,
		destination: "https://chatgpt.com/pricing/",
		plans: [{
			id: "chatgpt-plus",
			title: "ChatGPT Plus",
			duration: month,
			feature: language("ตัวอย่างแผนสำหรับเขียนและวิเคราะห์ไฟล์", "Example plan for writing and file analysis"),
			price: 690
		}]
	},
	{
		id: "gemini",
		name: "Google Gemini",
		category: "ai",
		logo: gemini_default,
		destination: "https://one.google.com/about/google-ai-plans/",
		plans: [{
			id: "gemini-pro",
			title: "Google AI Pro",
			duration: month,
			feature: language("ตัวอย่างแผนผู้ช่วย AI และพื้นที่จัดเก็บ", "Example AI assistant and storage plan"),
			price: 649
		}]
	},
	{
		id: "notion",
		name: "Notion",
		category: "productivity",
		logo: notion_default,
		destination: "https://www.notion.com/pricing",
		plans: [{
			id: "notion-plus",
			title: "Notion Plus",
			duration: month,
			feature: language("พื้นที่ทำงานสำหรับโน้ตและโปรเจกต์", "Workspace for notes and projects"),
			price: 349
		}, {
			id: "notion-business",
			title: "Notion Business",
			duration: month,
			feature: language("สิทธิ์และพื้นที่ทำงานของทีม", "Team access and workspace"),
			price: 549
		}]
	},
	{
		id: "figma",
		name: "Figma",
		category: "creative",
		logo: figma_default,
		destination: "https://www.figma.com/pricing/",
		plans: [{
			id: "figma-professional",
			title: "Figma Professional",
			duration: month,
			feature: language("ออกแบบ สร้างต้นแบบ และทำงานร่วมกัน", "Design, prototyping and collaboration"),
			price: 449
		}]
	},
	{
		id: "spotify",
		name: "Spotify",
		category: "streaming",
		logo: spotify_default,
		destination: "https://www.spotify.com/th-th/premium/",
		plans: [{
			id: "spotify-individual",
			title: "Spotify Premium Individual",
			duration: month,
			feature: language("ฟังเพลงแบบไม่มีโฆษณาสำหรับผู้ใช้หนึ่งคน", "Ad-free music for one listener"),
			price: 129
		}]
	},
	{
		id: "dropbox",
		name: "Dropbox",
		category: "digital",
		logo: dropbox_default,
		destination: "https://www.dropbox.com/plans",
		plans: [{
			id: "dropbox-plus",
			title: "Dropbox Plus",
			duration: month,
			feature: language("พื้นที่จัดเก็บและซิงก์ไฟล์", "Cloud storage and file sync"),
			price: 319
		}]
	}
];
var providerPages = new Set(workspacePlatforms.flatMap((platform) => [platform.destination, ...platform.plans.map((plan) => plan.destination)].filter((url) => !!url)));
function safeWorkspaceDestination(url) {
	return url && providerPages.has(url) ? url : void 0;
}
// src/components/HomepageMarketsShowcase.vue?vue&type=script&setup=true&lang.ts
var HomepageMarketsShowcase_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "HomepageMarketsShowcase",
	__ssrInlineRender: true,
	props: { preview: { type: Boolean } },
	setup(__props) {
		const props = __props;
		const { t } = useI18n();
		const networks = [
			{
				id: "facebook",
				name: "Facebook",
				glyph: UsersRound
			},
			{
				id: "instagram",
				name: "Instagram",
				glyph: Camera
			},
			{
				id: "tiktok",
				name: "TikTok",
				glyph: Music2
			},
			{
				id: "youtube",
				name: "YouTube",
				glyph: Video
			},
			{
				id: "x",
				name: "X",
				glyph: AtSign
			},
			{
				id: "line",
				name: "LINE",
				logo: line_brand_icon_default
			}
		];
		const showcases = [
			{
				setting: "accounts",
				label: "common.marketGameAccounts",
				live: "/game-accounts",
				sample: "/preview/accounts/listings",
				image: m03_hero_default,
				icon: UsersRound
			},
			{
				setting: "gear",
				label: "common.marketGear",
				live: "/offers/gear",
				sample: "/preview/gear/catalog",
				image: headphones_default,
				icon: Headphones
			},
			{
				setting: "membership",
				label: "common.marketMembership",
				live: "/offers/membership",
				sample: "/preview/memberships/catalog",
				icon: Radio
			}
		];
		const membershipMarks = workspacePlatforms.filter((item) => item.logo && [
			"hbo-max",
			"netflix",
			"disney-plus",
			"chatgpt"
		].includes(item.id));
		const visibleShowcases = computed(() => showcases.filter((item) => props.preview || websiteSettings.value.markets[item.setting]));
		const isSocialVisible = computed(() => props.preview || websiteSettings.value.markets.social);
		return (_ctx, _push, _parent, _attrs) => {
			if (isSocialVisible.value || visibleShowcases.value.length) {
				_push(`<section${ssrRenderAttrs(mergeProps({
					class: "homepage-market-showcase",
					"aria-labelledby": "home-digital-heading"
				}, _attrs))} data-v-176905b8><h2 id="home-digital-heading" data-v-176905b8>${ssrInterpolate(isSocialVisible.value ? unref(t)("common.marketSocial") : unref(t)("common.marketMembership"))}</h2>`);
				if (isSocialVisible.value) {
					_push(`<nav class="home-networks"${ssrRenderAttr("aria-label", unref(t)("common.marketSocial"))} data-v-176905b8><!--[-->`);
					ssrRenderList(networks, (network) => {
						_push(ssrRenderComponent(LocaleLink_default, {
							key: network.id,
							"data-network": network.id,
							to: __props.preview ? {
								path: "/preview/social/catalog",
								query: { platform: network.id }
							} : {
								path: "/services",
								query: { q: network.name }
							}
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									if ("logo" in network) _push(`<img${ssrRenderAttr("src", network.logo)} width="40" height="40" alt="" loading="lazy" data-v-176905b8${_scopeId}>`);
									else {
										_push(`<span class="home-network-glyph" data-v-176905b8${_scopeId}>`);
										ssrRenderVNode(_push, createVNode(resolveDynamicComponent(network.glyph), {
											size: 20,
											"aria-hidden": "true"
										}, null), _parent, _scopeId);
										_push(`</span>`);
									}
									_push(`<bdi data-v-176905b8${_scopeId}>${ssrInterpolate(network.name)}</bdi>`);
								} else return ["logo" in network ? (openBlock(), createBlock("img", {
									key: 0,
									src: network.logo,
									width: "40",
									height: "40",
									alt: "",
									loading: "lazy"
								}, null, 8, ["src"])) : (openBlock(), createBlock("span", {
									key: 1,
									class: "home-network-glyph"
								}, [(openBlock(), createBlock(resolveDynamicComponent(network.glyph), {
									size: 20,
									"aria-hidden": "true"
								}))])), createVNode("bdi", null, toDisplayString$1(network.name), 1)];
							}),
							_: 2
						}, _parent));
					});
					_push(`<!--]--></nav>`);
				} else _push(`<!---->`);
				if (visibleShowcases.value.length) {
					_push(`<div class="home-showcase-grid" data-v-176905b8><!--[-->`);
					ssrRenderList(visibleShowcases.value, (item) => {
						_push(ssrRenderComponent(LocaleLink_default, {
							key: item.setting,
							to: __props.preview ? item.sample : item.live,
							class: "home-showcase-card"
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									if ("image" in item) _push(`<img${ssrRenderAttr("src", item.image)} width="508" height="338" alt="" loading="lazy" data-v-176905b8${_scopeId}>`);
									else {
										_push(`<span class="home-showcase-platforms" data-v-176905b8${_scopeId}><!--[-->`);
										ssrRenderList(unref(membershipMarks), (platform) => {
											_push(`<img${ssrRenderAttr("src", platform.logo)}${ssrRenderAttr("alt", platform.name)} width="48" height="48" loading="lazy" data-v-176905b8${_scopeId}>`);
										});
										_push(`<!--]--></span>`);
									}
									_push(`<span class="home-showcase-caption" data-v-176905b8${_scopeId}>`);
									ssrRenderVNode(_push, createVNode(resolveDynamicComponent(item.icon), {
										size: 18,
										"aria-hidden": "true"
									}, null), _parent, _scopeId);
									_push(`${ssrInterpolate(unref(t)(item.label))}</span>`);
								} else return ["image" in item ? (openBlock(), createBlock("img", {
									key: 0,
									src: item.image,
									width: "508",
									height: "338",
									alt: "",
									loading: "lazy"
								}, null, 8, ["src"])) : (openBlock(), createBlock("span", {
									key: 1,
									class: "home-showcase-platforms"
								}, [(openBlock(true), createBlock(Fragment, null, renderList(unref(membershipMarks), (platform) => {
									return openBlock(), createBlock("img", {
										key: platform.id,
										src: platform.logo,
										alt: platform.name,
										width: "48",
										height: "48",
										loading: "lazy"
									}, null, 8, ["src", "alt"]);
								}), 128))])), createVNode("span", { class: "home-showcase-caption" }, [(openBlock(), createBlock(resolveDynamicComponent(item.icon), {
									size: 18,
									"aria-hidden": "true"
								})), createTextVNode(toDisplayString$1(unref(t)(item.label)), 1)])];
							}),
							_: 2
						}, _parent));
					});
					_push(`<!--]--></div>`);
				} else _push(`<!---->`);
				_push(`</section>`);
			} else _push(`<!---->`);
		};
	}
});
// src/components/HomepageMarketsShowcase.vue
var _sfc_setup$1 = HomepageMarketsShowcase_vue_vue_type_script_setup_true_lang_default.setup;
HomepageMarketsShowcase_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/HomepageMarketsShowcase.vue");
	return _sfc_setup$1 ? _sfc_setup$1(props, ctx) : void 0;
};
var HomepageMarketsShowcase_default = /*#__PURE__*/ _plugin_vue_export_helper_default(HomepageMarketsShowcase_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-176905b8"]]);
// src/pages/Storefront.vue?vue&type=script&setup=true&lang.ts
var catalogCoverSizes = "auto, (max-width: 640px) 45vw, (max-width: 1000px) 30vw, (max-width: 1280px) 23vw, 294px";
var Storefront_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "Storefront",
	__ssrInlineRender: true,
	setup(__props) {
		function normalizeGames(value) {
			return Array.isArray(value) ? value.filter((game) => !!game && typeof game === "object" && typeof game.name === "string") : [];
		}
		function normalizeArticles(value) {
			return Array.isArray(value) ? value.filter((article) => !!article && typeof article === "object") : [];
		}
		const { t, locale } = useI18n();
		const route = useRoute();
		const snapshot = usePublicData();
		const search = computed(() => typeof route.query.q === "string" ? route.query.q.trim() : "");
		const category = ref("");
		const catalogOpened = ref(false);
		const games = ref(normalizeGames(snapshot.value?.catalog?.games));
		const articles = ref(normalizeArticles(snapshot.value?.articles));
		const catalog = ref(snapshot.value?.shop);
		const error = ref("");
		const loading = ref(!snapshot.value);
		const categories = computed(() => [...new Set(games.value.map((g) => g.category).filter((c) => !!c))]);
		watch(categories, (available) => {
			if (category.value && !available.includes(category.value)) category.value = "";
		});
		const isDuplicateGame = useDuplicateGameNames(games);
		const visibleGames = computed(() => games.value.filter((g) => (!category.value || g.category === category.value) && g.name.toLowerCase().includes(search.value.toLowerCase())));
		const enabledSections = computed(() => websiteSettings.value.home.sections.filter((block) => block.enabled));
		const contactLinks = computed(() => [
			["WhatsApp", websiteSettings.value.contact.whatsapp_url],
			["LINE", websiteSettings.value.contact.line_url],
			["Facebook", websiteSettings.value.contact.facebook_url],
			["Instagram", websiteSettings.value.contact.instagram_url],
			["YouTube", websiteSettings.value.contact.youtube_url]
		].filter((item) => !!item[1]));
		const hero = computed(() => websiteSettings.value.hero);
		const showShowcaseAfterMarket = computed(() => !enabledSections.value.some(({ id }) => id === "featured_games") || !websiteSettings.value.markets.games);
		const heroTargetEnabled = computed(() => !marketNavigation.some(({ href }) => isMarketPathActive(hero.value.link.split(/[?#]/)[0] || "/", href) && !websiteSettings.value.markets[marketSettingByHref[href]]));
		function chosen(items, ids) {
			const byId = new Map(items.map((item) => [String(item.id), item]));
			return ids.flatMap((id) => byId.get(id) ?? []);
		}
		const featuredProducts = computed(() => {
			const choices = websiteSettings.value.home.featured_product_ids;
			const items = catalog.value?.products || [];
			return choices.length ? chosen(items, choices) : items.slice(0, 4);
		});
		const featuredGames = computed(() => {
			const choices = websiteSettings.value.home.featured_game_ids;
			return featuredGamesWithArt(choices.length ? chosen(games.value, choices) : games.value.filter((g) => g.popular === true || g.popular === 1), games.value, 7, "logo");
		});
		function cardLogo(game) {
			return resolveGameArt(game).logo;
		}
		const news = computed(() => articles.value.filter((a) => ![
			"skin",
			"event",
			"promotion",
			"help"
		].includes(a.category)).slice(0, 3));
		const skins = computed(() => articles.value.filter((a) => a.category === "skin" && contentStatus(a) !== "ended").slice(0, 3));
		const events = computed(() => articles.value.filter((a) => a.category === "event" && contentStatus(a) !== "ended").slice(0, 3));
		const promotions = computed(() => articles.value.filter((a) => a.category === "promotion" && promotionStatus(a) === "available").slice(0, 3));
		const results = computed(() => {
			const source = snapshot.value;
			if (!search.value || source?.locale !== locale.value) return [];
			const index = buildStorefrontSearchResults(normalizeGames(source.catalog?.games), source.catalog?.services || [], source.shop, normalizeArticles(source.articles), t);
			const sampleProductRoutes = new Set((source.shop?.products ?? []).filter((product) => product.is_sample === true).map((product) => publicDetailRoute("shop", product.sku, product.localized_slug).path));
			return filterStorefrontSearchResults(index, search.value, locale.value).map((item) => sampleProductRoutes.has(item.to.path) ? {
				...item,
				is_sample: true
			} : item);
		});
		async function load() {
			loading.value = true;
			error.value = "";
			try {
				const [store, editorial, live] = await Promise.all([
					api("shop/products"),
					api("market/articles"),
					api("market/catalog")
				]);
				catalog.value = store;
				articles.value = normalizeArticles(editorial?.articles);
				games.value = normalizeGames(live?.games);
			} catch {
				error.value = t("storefront.catalogUnavailable");
			} finally {
				loading.value = false;
			}
		}
		onMounted(() => {
			if (!snapshot.value) return load();
		});
		watch(snapshot, (data) => {
			if (data) {
				games.value = normalizeGames(data.catalog?.games);
				articles.value = normalizeArticles(data.articles);
				catalog.value = data.shop;
				loading.value = false;
			}
		});
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[-->`);
			if (search.value) _push(ssrRenderComponent(StorefrontSearch_default, {
				query: search.value,
				fallback: results.value,
				games: games.value,
				articles: articles.value
			}, null, _parent));
			else _push(`<!---->`);
			if (error.value) _push(`<p role="alert" data-v-6b1c19fc>${ssrInterpolate(error.value)} <button data-v-6b1c19fc>${ssrInterpolate(_ctx.$t("ui.retry"))}</button></p>`);
			else _push(`<!---->`);
			_push(`<!--[-->`);
			ssrRenderList(enabledSections.value, (block) => {
				_push(`<!--[-->`);
				if (block.id === "hero") _push(ssrRenderComponent(HomepageHero_default, {
					image: hero.value.image_url,
					subtitle: hero.value.subtitle || block.subtitle || unref(snapshot)?.translation?.description || unref(t)("common.subtitle")
				}, {
					actions: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							if (heroTargetEnabled.value) _push(ssrRenderComponent(_component_LocaleLink, { to: hero.value.link }, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) {
										_push(`${ssrInterpolate(unref(t)("common.cta"))} `);
										_push(ssrRenderComponent(unref(ArrowRight), {
											size: 17,
											"aria-hidden": "true"
										}, null, _parent, _scopeId));
									} else return [createTextVNode(toDisplayString$1(unref(t)("common.cta")) + " ", 1), createVNode(unref(ArrowRight), {
										size: 17,
										"aria-hidden": "true"
									})];
								}),
								_: 2
							}, _parent, _scopeId));
							else _push(`<!---->`);
							if (unref(websiteSettings).markets.accounts) _push(ssrRenderComponent(_component_LocaleLink, {
								class: "hero-secondary",
								to: "/game-accounts"
							}, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) {
										_push(`${ssrInterpolate(unref(t)("common.marketGameAccounts"))} `);
										_push(ssrRenderComponent(unref(Gamepad2), {
											size: 17,
											"aria-hidden": "true"
										}, null, _parent, _scopeId));
									} else return [createTextVNode(toDisplayString$1(unref(t)("common.marketGameAccounts")) + " ", 1), createVNode(unref(Gamepad2), {
										size: 17,
										"aria-hidden": "true"
									})];
								}),
								_: 2
							}, _parent, _scopeId));
							else _push(`<!---->`);
						} else return [heroTargetEnabled.value ? (openBlock(), createBlock(_component_LocaleLink, {
							key: 0,
							to: hero.value.link
						}, {
							default: withCtx(() => [createTextVNode(toDisplayString$1(unref(t)("common.cta")) + " ", 1), createVNode(unref(ArrowRight), {
								size: 17,
								"aria-hidden": "true"
							})]),
							_: 1
						}, 8, ["to"])) : createCommentVNode("", true), unref(websiteSettings).markets.accounts ? (openBlock(), createBlock(_component_LocaleLink, {
							key: 1,
							class: "hero-secondary",
							to: "/game-accounts"
						}, {
							default: withCtx(() => [createTextVNode(toDisplayString$1(unref(t)("common.marketGameAccounts")) + " ", 1), createVNode(unref(Gamepad2), {
								size: 17,
								"aria-hidden": "true"
							})]),
							_: 1
						})) : createCommentVNode("", true)];
					}),
					note: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<span class="hero-trust" data-v-6b1c19fc${_scopeId}>`);
							_push(ssrRenderComponent(unref(ShieldCheck), {
								size: 16,
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
							_push(` ${ssrInterpolate(_ctx.$t("storefront.paymentUnavailable"))}</span>`);
						} else return [createVNode("span", { class: "hero-trust" }, [createVNode(unref(ShieldCheck), {
							size: 16,
							"aria-hidden": "true"
						}), createTextVNode(" " + toDisplayString$1(_ctx.$t("storefront.paymentUnavailable")), 1)])];
					}),
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							if (hero.value.title || block.title) _push(`<!--[-->${ssrInterpolate(hero.value.title || block.title)}<!--]-->`);
							else if (unref(snapshot)?.translation?.title) _push(`<!--[-->${ssrInterpolate(unref(snapshot).translation.title)}<!--]-->`);
							else _push(`<!--[-->${ssrInterpolate(unref(t)("common.headline1"))} <em data-v-6b1c19fc${_scopeId}>${ssrInterpolate(unref(t)("common.headline2"))}</em><!--]-->`);
						} else return [hero.value.title || block.title ? (openBlock(), createBlock(Fragment, { key: 0 }, [createTextVNode(toDisplayString$1(hero.value.title || block.title), 1)], 64)) : unref(snapshot)?.translation?.title ? (openBlock(), createBlock(Fragment, { key: 1 }, [createTextVNode(toDisplayString$1(unref(snapshot).translation.title), 1)], 64)) : (openBlock(), createBlock(Fragment, { key: 2 }, [createTextVNode(toDisplayString$1(unref(t)("common.headline1")) + " ", 1), createVNode("em", null, toDisplayString$1(unref(t)("common.headline2")), 1)], 64))];
					}),
					_: 2
				}, _parent));
				else _push(`<!---->`);
				if (block.id === "markets" && Object.values(unref(websiteSettings).markets).some(Boolean)) {
					_push(`<!--[-->`);
					if (block.title) _push(`<h2 data-v-6b1c19fc>${ssrInterpolate(block.title)}</h2>`);
					else _push(`<!---->`);
					if (block.subtitle) _push(`<p data-v-6b1c19fc>${ssrInterpolate(block.subtitle)}</p>`);
					else _push(`<!---->`);
					_push(ssrRenderComponent(HomepageMarketCards_default, null, null, _parent));
					if (showShowcaseAfterMarket.value) _push(ssrRenderComponent(HomepageMarketsShowcase_default, null, null, _parent));
					else _push(`<!---->`);
					_push(`<!--]-->`);
				} else _push(`<!---->`);
				if (block.id === "featured_games" && unref(websiteSettings).markets.games && !error.value && featuredGames.value.length) {
					_push(`<section class="discovery-section featured-games-section" data-v-6b1c19fc><div class="section-heading" data-v-6b1c19fc><h2 class="home-game-heading" data-v-6b1c19fc>`);
					_push(ssrRenderComponent(unref(Gamepad2), { "aria-hidden": "true" }, null, _parent));
					_push(`${ssrInterpolate(block.title || _ctx.$t("storefront.featuredGamesTitle"))}</h2>`);
					if (block.subtitle) _push(`<p data-v-6b1c19fc>${ssrInterpolate(block.subtitle)}</p>`);
					else _push(`<!---->`);
					_push(ssrRenderComponent(_component_LocaleLink, {
						class: "section-link",
						to: "/games"
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								_push(`${ssrInterpolate(_ctx.$t("ui.viewAll"))} `);
								_push(ssrRenderComponent(unref(ArrowRight), { size: 17 }, null, _parent, _scopeId));
							} else return [createTextVNode(toDisplayString$1(_ctx.$t("ui.viewAll")) + " ", 1), createVNode(unref(ArrowRight), { size: 17 })];
						}),
						_: 2
					}, _parent));
					_push(`</div><div class="home-popular-row" data-v-6b1c19fc><!--[-->`);
					ssrRenderList(featuredGames.value, (g) => {
						_push(ssrRenderComponent(_component_LocaleLink, {
							key: g.id,
							to: unref(publicDetailRoute)("games", g.id, g.localized_slug),
							class: "visual-card featured-game-card"
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									_push(ssrRenderComponent(OfficialGameLogo_default, {
										logo: cardLogo(g),
										name: g.name,
										eager: "",
										decorative: ""
									}, null, _parent, _scopeId));
									_push(`<div class="home-popular-copy" data-v-6b1c19fc${_scopeId}><h3 data-v-6b1c19fc${_scopeId}>${ssrInterpolate(g.name)}</h3><p data-v-6b1c19fc${_scopeId}>${ssrInterpolate(g.price !== null ? _ctx.$t("common.fromPrice") + " " + unref(money)(g.price) : _ctx.$t("common.details"))}</p><small class="home-game-logo-status" data-v-6b1c19fc${_scopeId}>${ssrInterpolate(_ctx.$t("realContent.imageUnavailable"))}</small>`);
									if (unref(isDuplicateGame)(g.name)) {
										_push(`<small class="game-offer-identity" data-v-6b1c19fc${_scopeId}>#${ssrInterpolate(g.id)}`);
										if (g.category) _push(`<!--[--> · ${ssrInterpolate(g.category)}<!--]-->`);
										else _push(`<!---->`);
										_push(`</small>`);
									} else _push(`<!---->`);
									_push(`</div>`);
								} else return [createVNode(OfficialGameLogo_default, {
									logo: cardLogo(g),
									name: g.name,
									eager: "",
									decorative: ""
								}, null, 8, ["logo", "name"]), createVNode("div", { class: "home-popular-copy" }, [
									createVNode("h3", null, toDisplayString$1(g.name), 1),
									createVNode("p", null, toDisplayString$1(g.price !== null ? _ctx.$t("common.fromPrice") + " " + unref(money)(g.price) : _ctx.$t("common.details")), 1),
									createVNode("small", { class: "home-game-logo-status" }, toDisplayString$1(_ctx.$t("realContent.imageUnavailable")), 1),
									unref(isDuplicateGame)(g.name) ? (openBlock(), createBlock("small", {
										key: 0,
										class: "game-offer-identity"
									}, [createTextVNode("#" + toDisplayString$1(g.id), 1), g.category ? (openBlock(), createBlock(Fragment, { key: 0 }, [createTextVNode(" · " + toDisplayString$1(g.category), 1)], 64)) : createCommentVNode("", true)])) : createCommentVNode("", true)
								])];
							}),
							_: 2
						}, _parent));
					});
					_push(`<!--]--></div></section>`);
				} else _push(`<!---->`);
				if (block.id === "featured_games" && !showShowcaseAfterMarket.value && enabledSections.value.some(({ id }) => id === "markets")) _push(ssrRenderComponent(HomepageMarketsShowcase_default, null, null, _parent));
				else _push(`<!---->`);
				if (block.id === "featured_games" && unref(websiteSettings).markets.games && !error.value) {
					_push(`<section class="discovery-section all-games-section" data-v-6b1c19fc><div class="section-heading" data-v-6b1c19fc><div data-v-6b1c19fc><h2 data-v-6b1c19fc>${ssrInterpolate(_ctx.$t("storefront.allGamesTitle"))}</h2></div>`);
					_push(ssrRenderComponent(_component_LocaleLink, {
						class: "section-link",
						to: "/games"
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								_push(`${ssrInterpolate(_ctx.$t("ui.viewAll"))} `);
								_push(ssrRenderComponent(unref(ArrowRight), { size: 17 }, null, _parent, _scopeId));
							} else return [createTextVNode(toDisplayString$1(_ctx.$t("ui.viewAll")) + " ", 1), createVNode(unref(ArrowRight), { size: 17 })];
						}),
						_: 2
					}, _parent));
					_push(`</div><details class="all-games-disclosure" data-v-6b1c19fc><summary data-v-6b1c19fc>${ssrInterpolate(_ctx.$t("ui.viewAll"))} · ${ssrInterpolate(games.value.length)}</summary>`);
					if (categories.value.length) {
						_push(`<div class="category-tabs" data-v-6b1c19fc><button${ssrRenderAttr("aria-pressed", !category.value)} data-v-6b1c19fc>${ssrInterpolate(_ctx.$t("common.all"))} `);
						if (games.value.length) _push(`<span data-v-6b1c19fc>${ssrInterpolate(games.value.length)}</span>`);
						else _push(`<!---->`);
						_push(`</button><!--[-->`);
						ssrRenderList(categories.value, (c) => {
							_push(`<button${ssrRenderAttr("aria-pressed", category.value === c)} data-v-6b1c19fc>${ssrInterpolate(c)}</button>`);
						});
						_push(`<!--]--></div>`);
					} else _push(`<!---->`);
					if (loading.value) {
						_push(`<div class="game-card-grid" role="status"${ssrRenderAttr("aria-label", _ctx.$t("ui.loadingGames"))} data-v-6b1c19fc><!--[-->`);
						ssrRenderList(8, (n) => {
							_push(ssrRenderComponent(unref(Skeleton_default), {
								key: n,
								class: "h-64 rounded-2xl"
							}, null, _parent));
						});
						_push(`<!--]--></div>`);
					} else {
						_push(`<div class="game-card-grid" data-v-6b1c19fc><!--[-->`);
						ssrRenderList(visibleGames.value, (g) => {
							_push(ssrRenderComponent(_component_LocaleLink, {
								key: g.id,
								to: unref(publicDetailRoute)("games", g.id, g.localized_slug),
								class: "visual-card storefront-game-card"
							}, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) {
										if (catalogOpened.value) _push(ssrRenderComponent(OfficialGameLogo_default, {
											logo: cardLogo(g),
											name: g.name,
											decorative: ""
										}, null, _parent, _scopeId));
										else _push(`<!---->`);
										_push(`<div class="visual-card-body" data-v-6b1c19fc${_scopeId}><h3 data-v-6b1c19fc${_scopeId}>${ssrInterpolate(g.name)}</h3><p data-v-6b1c19fc${_scopeId}>${ssrInterpolate(g.price !== null ? _ctx.$t("common.fromPrice") + " " + unref(money)(g.price) : _ctx.$t("common.details"))}</p><small class="home-game-logo-status" data-v-6b1c19fc${_scopeId}>${ssrInterpolate(_ctx.$t("realContent.imageUnavailable"))}</small>`);
										if (unref(isDuplicateGame)(g.name)) {
											_push(`<small class="game-offer-identity" data-v-6b1c19fc${_scopeId}>#${ssrInterpolate(g.id)}`);
											if (g.category) _push(`<!--[--> · ${ssrInterpolate(g.category)}<!--]-->`);
											else _push(`<!---->`);
											_push(`</small>`);
										} else _push(`<!---->`);
										_push(`<span class="card-arrow" data-v-6b1c19fc${_scopeId}>`);
										_push(ssrRenderComponent(unref(ArrowRight), { size: 17 }, null, _parent, _scopeId));
										_push(`</span></div>`);
									} else return [catalogOpened.value ? (openBlock(), createBlock(OfficialGameLogo_default, {
										key: 0,
										logo: cardLogo(g),
										name: g.name,
										decorative: ""
									}, null, 8, ["logo", "name"])) : createCommentVNode("", true), createVNode("div", { class: "visual-card-body" }, [
										createVNode("h3", null, toDisplayString$1(g.name), 1),
										createVNode("p", null, toDisplayString$1(g.price !== null ? _ctx.$t("common.fromPrice") + " " + unref(money)(g.price) : _ctx.$t("common.details")), 1),
										createVNode("small", { class: "home-game-logo-status" }, toDisplayString$1(_ctx.$t("realContent.imageUnavailable")), 1),
										unref(isDuplicateGame)(g.name) ? (openBlock(), createBlock("small", {
											key: 0,
											class: "game-offer-identity"
										}, [createTextVNode("#" + toDisplayString$1(g.id), 1), g.category ? (openBlock(), createBlock(Fragment, { key: 0 }, [createTextVNode(" · " + toDisplayString$1(g.category), 1)], 64)) : createCommentVNode("", true)])) : createCommentVNode("", true),
										createVNode("span", { class: "card-arrow" }, [createVNode(unref(ArrowRight), { size: 17 })])
									])];
								}),
								_: 2
							}, _parent));
						});
						_push(`<!--]--></div>`);
					}
					_push(`</details></section>`);
				} else _push(`<!---->`);
				if (block.id === "featured_products" && !error.value && featuredProducts.value.length) {
					_push(`<section class="discovery-section product-gallery" data-v-6b1c19fc><div class="section-heading" data-v-6b1c19fc><h2 data-v-6b1c19fc>${ssrInterpolate(block.title || _ctx.$t("storefront.010"))}</h2>`);
					if (block.subtitle) _push(`<p data-v-6b1c19fc>${ssrInterpolate(block.subtitle)}</p>`);
					else _push(`<!---->`);
					_push(ssrRenderComponent(_component_LocaleLink, {
						class: "section-link",
						to: "/shop"
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								_push(`${ssrInterpolate(_ctx.$t("ui.viewAll"))} `);
								_push(ssrRenderComponent(unref(ArrowRight), { size: 17 }, null, _parent, _scopeId));
							} else return [createTextVNode(toDisplayString$1(_ctx.$t("ui.viewAll")) + " ", 1), createVNode(unref(ArrowRight), { size: 17 })];
						}),
						_: 2
					}, _parent));
					_push(`</div><div class="game-card-grid" data-v-6b1c19fc><!--[-->`);
					ssrRenderList(featuredProducts.value, (p) => {
						_push(ssrRenderComponent(_component_LocaleLink, {
							key: p.id,
							class: "visual-card shop-gallery-card",
							to: unref(publicDetailRoute)("shop", p.sku, p.localized_slug)
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									_push(ssrRenderComponent(MediaCover_default, {
										variant: "banner",
										sizes: catalogCoverSizes,
										src: p.image,
										alt: p.image_alt,
										title: p.name,
										credit: p.image_credit,
										kind: p.platform
									}, null, _parent, _scopeId));
									_push(`<div class="visual-card-body" data-v-6b1c19fc${_scopeId}><h3 data-v-6b1c19fc${_scopeId}>${ssrInterpolate(p.name)}</h3>`);
									if (p.is_sample) _push(`<small class="product-sample-label" data-v-6b1c19fc${_scopeId}>${ssrInterpolate(unref(sampleLabel)(unref(locale)))}</small>`);
									else _push(`<!---->`);
									_push(`<p data-v-6b1c19fc${_scopeId}>${ssrInterpolate(unref(money)(p.price))}</p></div>`);
								} else return [createVNode(MediaCover_default, {
									variant: "banner",
									sizes: catalogCoverSizes,
									src: p.image,
									alt: p.image_alt,
									title: p.name,
									credit: p.image_credit,
									kind: p.platform
								}, null, 8, [
									"src",
									"alt",
									"title",
									"credit",
									"kind"
								]), createVNode("div", { class: "visual-card-body" }, [
									createVNode("h3", null, toDisplayString$1(p.name), 1),
									p.is_sample ? (openBlock(), createBlock("small", {
										key: 0,
										class: "product-sample-label"
									}, toDisplayString$1(unref(sampleLabel)(unref(locale))), 1)) : createCommentVNode("", true),
									createVNode("p", null, toDisplayString$1(unref(money)(p.price)), 1)
								])];
							}),
							_: 2
						}, _parent));
					});
					_push(`<!--]--></div></section>`);
				} else _push(`<!---->`);
				if (block.id === "promotions" && !error.value) {
					_push(`<section class="discovery-section" data-v-6b1c19fc><div class="section-heading" data-v-6b1c19fc><div data-v-6b1c19fc><p class="eyebrow" data-v-6b1c19fc>${ssrInterpolate(_ctx.$t("storefront.heroOffersEyebrow"))}</p><h2 data-v-6b1c19fc>${ssrInterpolate(block.title || _ctx.$t("common.promotions"))}</h2>`);
					if (block.subtitle) _push(`<p data-v-6b1c19fc>${ssrInterpolate(block.subtitle)}</p>`);
					else _push(`<!---->`);
					_push(`</div>`);
					_push(ssrRenderComponent(_component_LocaleLink, {
						class: "section-link",
						to: "/promotions"
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								_push(`${ssrInterpolate(_ctx.$t("ui.viewAll"))} `);
								_push(ssrRenderComponent(unref(ArrowRight), { size: 17 }, null, _parent, _scopeId));
							} else return [createTextVNode(toDisplayString$1(_ctx.$t("ui.viewAll")) + " ", 1), createVNode(unref(ArrowRight), { size: 17 })];
						}),
						_: 2
					}, _parent));
					_push(`</div>`);
					if (promotions.value.length) {
						_push(`<div class="tile-grid" data-v-6b1c19fc><!--[-->`);
						ssrRenderList(promotions.value, (promotion) => {
							_push(`<article class="surface" data-v-6b1c19fc>`);
							if (promotion.is_sample === true) _push(ssrRenderComponent(EditorialSample_default, { slug: promotion.slug }, null, _parent));
							else if (promotion.image) _push(ssrRenderComponent(MediaCover_default, {
								variant: "banner",
								src: promotion.image,
								title: promotion.title,
								alt: promotion.image_alt,
								credit: promotion.image_credit
							}, null, _parent));
							else _push(`<!---->`);
							_push(`<h3 data-v-6b1c19fc>${ssrInterpolate(promotion.title)}</h3><p data-v-6b1c19fc>${ssrInterpolate(promotion.summary)}</p>`);
							_push(ssrRenderComponent(_component_LocaleLink, { to: {
								path: "/promotions",
								query: { article: promotion.slug }
							} }, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) _push(`${ssrInterpolate(_ctx.$t(promotion.is_sample === true ? "common.details" : "storefront.019"))}`);
									else return [createTextVNode(toDisplayString$1(_ctx.$t(promotion.is_sample === true ? "common.details" : "storefront.019")), 1)];
								}),
								_: 2
							}, _parent));
							_push(`</article>`);
						});
						_push(`<!--]--></div>`);
					} else _push(ssrRenderComponent(EmptyPanel_default, {
						title: _ctx.$t("storefront.020"),
						description: _ctx.$t("storefront.021"),
						to: "/games",
						action: _ctx.$t("storefront.022")
					}, null, _parent));
					_push(`</section>`);
				} else _push(`<!---->`);
				if (block.id === "skins" && !error.value) {
					_push(`<section class="discovery-section" data-v-6b1c19fc><div class="section-heading" data-v-6b1c19fc><div data-v-6b1c19fc><h2 data-v-6b1c19fc>${ssrInterpolate(block.title || _ctx.$t("common.skins"))}</h2>`);
					if (block.subtitle) _push(`<p data-v-6b1c19fc>${ssrInterpolate(block.subtitle)}</p>`);
					else _push(`<!---->`);
					_push(`</div>`);
					_push(ssrRenderComponent(_component_LocaleLink, {
						class: "section-link",
						to: "/skins"
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								_push(`${ssrInterpolate(_ctx.$t("ui.viewAll"))} `);
								_push(ssrRenderComponent(unref(ArrowRight), { size: 17 }, null, _parent, _scopeId));
							} else return [createTextVNode(toDisplayString$1(_ctx.$t("ui.viewAll")) + " ", 1), createVNode(unref(ArrowRight), { size: 17 })];
						}),
						_: 2
					}, _parent));
					_push(`</div>`);
					if (skins.value.length) {
						_push(`<div class="tile-grid home-editorial-grid" data-v-6b1c19fc><!--[-->`);
						ssrRenderList(skins.value, (a) => {
							_push(ssrRenderComponent(_component_LocaleLink, {
								key: a.slug,
								class: "visual-card",
								to: unref(publicDetailRoute)("news", a.slug, a.localized_slug)
							}, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) {
										if (a.is_sample === true) _push(ssrRenderComponent(EditorialSample_default, {
											slug: a.slug,
											cover: ""
										}, null, _parent, _scopeId));
										else _push(ssrRenderComponent(MediaCover_default, {
											variant: "banner",
											src: a.image,
											alt: a.image_alt,
											title: a.game || a.title,
											credit: a.image_credit
										}, null, _parent, _scopeId));
										_push(`<div class="visual-card-body" data-v-6b1c19fc${_scopeId}><h3 data-v-6b1c19fc${_scopeId}>${ssrInterpolate(a.title)}</h3><p data-v-6b1c19fc${_scopeId}>${ssrInterpolate(a.summary)}</p></div>`);
									} else return [a.is_sample === true ? (openBlock(), createBlock(EditorialSample_default, {
										key: 0,
										slug: a.slug,
										cover: ""
									}, null, 8, ["slug"])) : (openBlock(), createBlock(MediaCover_default, {
										key: 1,
										variant: "banner",
										src: a.image,
										alt: a.image_alt,
										title: a.game || a.title,
										credit: a.image_credit
									}, null, 8, [
										"src",
										"alt",
										"title",
										"credit"
									])), createVNode("div", { class: "visual-card-body" }, [createVNode("h3", null, toDisplayString$1(a.title), 1), createVNode("p", null, toDisplayString$1(a.summary), 1)])];
								}),
								_: 2
							}, _parent));
						});
						_push(`<!--]--></div>`);
					} else _push(ssrRenderComponent(EmptyPanel_default, {
						title: _ctx.$t("storefront.skinsEmptyTitle"),
						description: _ctx.$t("storefront.026"),
						to: "/skins",
						action: _ctx.$t("ui.viewAll")
					}, null, _parent));
					_push(`</section>`);
				} else _push(`<!---->`);
				if (block.id === "events" && !error.value) {
					_push(`<section class="discovery-section" data-v-6b1c19fc><div class="section-heading" data-v-6b1c19fc><div data-v-6b1c19fc><h2 data-v-6b1c19fc>${ssrInterpolate(block.title || _ctx.$t("common.events"))}</h2>`);
					if (block.subtitle) _push(`<p data-v-6b1c19fc>${ssrInterpolate(block.subtitle)}</p>`);
					else _push(`<!---->`);
					_push(`</div>`);
					_push(ssrRenderComponent(_component_LocaleLink, {
						class: "section-link",
						to: "/events"
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								_push(`${ssrInterpolate(_ctx.$t("ui.viewAll"))} `);
								_push(ssrRenderComponent(unref(ArrowRight), { size: 17 }, null, _parent, _scopeId));
							} else return [createTextVNode(toDisplayString$1(_ctx.$t("ui.viewAll")) + " ", 1), createVNode(unref(ArrowRight), { size: 17 })];
						}),
						_: 2
					}, _parent));
					_push(`</div>`);
					if (events.value.length) {
						_push(`<div class="tile-grid home-editorial-grid" data-v-6b1c19fc><!--[-->`);
						ssrRenderList(events.value, (a) => {
							_push(ssrRenderComponent(_component_LocaleLink, {
								key: a.slug,
								class: "visual-card",
								to: unref(publicDetailRoute)("news", a.slug, a.localized_slug)
							}, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) {
										if (a.is_sample === true) _push(ssrRenderComponent(EditorialSample_default, {
											slug: a.slug,
											cover: ""
										}, null, _parent, _scopeId));
										else _push(ssrRenderComponent(MediaCover_default, {
											variant: "banner",
											src: a.image,
											alt: a.image_alt,
											title: a.game || a.title,
											credit: a.image_credit
										}, null, _parent, _scopeId));
										_push(`<div class="visual-card-body" data-v-6b1c19fc${_scopeId}><h3 data-v-6b1c19fc${_scopeId}>${ssrInterpolate(a.title)}</h3><p data-v-6b1c19fc${_scopeId}>${ssrInterpolate(a.summary)}</p></div>`);
									} else return [a.is_sample === true ? (openBlock(), createBlock(EditorialSample_default, {
										key: 0,
										slug: a.slug,
										cover: ""
									}, null, 8, ["slug"])) : (openBlock(), createBlock(MediaCover_default, {
										key: 1,
										variant: "banner",
										src: a.image,
										alt: a.image_alt,
										title: a.game || a.title,
										credit: a.image_credit
									}, null, 8, [
										"src",
										"alt",
										"title",
										"credit"
									])), createVNode("div", { class: "visual-card-body" }, [createVNode("h3", null, toDisplayString$1(a.title), 1), createVNode("p", null, toDisplayString$1(a.summary), 1)])];
								}),
								_: 2
							}, _parent));
						});
						_push(`<!--]--></div>`);
					} else _push(ssrRenderComponent(EmptyPanel_default, {
						title: _ctx.$t("storefront.eventsEmptyTitle"),
						description: _ctx.$t("storefront.026"),
						to: "/events",
						action: _ctx.$t("ui.viewAll")
					}, null, _parent));
					_push(`</section>`);
				} else _push(`<!---->`);
				if (block.id === "news" && !error.value) {
					_push(`<section class="discovery-section" data-v-6b1c19fc><div class="section-heading" data-v-6b1c19fc><div data-v-6b1c19fc><p class="eyebrow" data-v-6b1c19fc>${ssrInterpolate(_ctx.$t("storefront.heroNewsEyebrow"))}</p><h2 data-v-6b1c19fc>${ssrInterpolate(block.title || _ctx.$t("storefront.023"))}</h2>`);
					if (block.subtitle) _push(`<p data-v-6b1c19fc>${ssrInterpolate(block.subtitle)}</p>`);
					else _push(`<!---->`);
					_push(`</div>`);
					_push(ssrRenderComponent(_component_LocaleLink, {
						class: "section-link",
						to: "/news"
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								_push(`${ssrInterpolate(_ctx.$t("storefront.024"))} `);
								_push(ssrRenderComponent(unref(ArrowRight), { size: 17 }, null, _parent, _scopeId));
							} else return [createTextVNode(toDisplayString$1(_ctx.$t("storefront.024")) + " ", 1), createVNode(unref(ArrowRight), { size: 17 })];
						}),
						_: 2
					}, _parent));
					_push(`</div>`);
					if (news.value.length) {
						_push(`<div class="tile-grid home-editorial-grid" data-v-6b1c19fc><!--[-->`);
						ssrRenderList(news.value, (a) => {
							_push(ssrRenderComponent(_component_LocaleLink, {
								key: a.slug,
								class: "visual-card",
								to: unref(publicDetailRoute)("news", a.slug, a.localized_slug)
							}, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) {
										if (a.is_sample === true) _push(ssrRenderComponent(EditorialSample_default, {
											slug: a.slug,
											cover: ""
										}, null, _parent, _scopeId));
										else _push(ssrRenderComponent(MediaCover_default, {
											variant: "banner",
											src: a.image,
											alt: a.image_alt,
											title: a.game || a.title,
											credit: a.image_credit
										}, null, _parent, _scopeId));
										_push(`<div class="visual-card-body" data-v-6b1c19fc${_scopeId}><h3 data-v-6b1c19fc${_scopeId}>${ssrInterpolate(a.title)}</h3><p data-v-6b1c19fc${_scopeId}>${ssrInterpolate(a.summary)}</p></div>`);
									} else return [a.is_sample === true ? (openBlock(), createBlock(EditorialSample_default, {
										key: 0,
										slug: a.slug,
										cover: ""
									}, null, 8, ["slug"])) : (openBlock(), createBlock(MediaCover_default, {
										key: 1,
										variant: "banner",
										src: a.image,
										alt: a.image_alt,
										title: a.game || a.title,
										credit: a.image_credit
									}, null, 8, [
										"src",
										"alt",
										"title",
										"credit"
									])), createVNode("div", { class: "visual-card-body" }, [createVNode("h3", null, toDisplayString$1(a.title), 1), createVNode("p", null, toDisplayString$1(a.summary), 1)])];
								}),
								_: 2
							}, _parent));
						});
						_push(`<!--]--></div>`);
					} else _push(ssrRenderComponent(EmptyPanel_default, {
						title: _ctx.$t("storefront.025"),
						description: _ctx.$t("storefront.026"),
						to: "/news",
						action: _ctx.$t("storefront.027")
					}, null, _parent));
					_push(`</section>`);
				} else _push(`<!---->`);
				if (block.id === "contact" && (block.title || block.subtitle || contactLinks.value.length || unref(websiteSettings).contact.email || unref(websiteSettings).contact.phone)) {
					_push(`<section class="surface" data-v-6b1c19fc><h2 data-v-6b1c19fc>${ssrInterpolate(block.title || _ctx.$t("app.012"))}</h2>`);
					if (block.subtitle) _push(`<p data-v-6b1c19fc>${ssrInterpolate(block.subtitle)}</p>`);
					else _push(`<!---->`);
					if (unref(websiteSettings).contact.email) _push(`<p data-v-6b1c19fc><a${ssrRenderAttr("href", "mailto:" + unref(websiteSettings).contact.email)} data-v-6b1c19fc>${ssrInterpolate(unref(websiteSettings).contact.email)}</a></p>`);
					else _push(`<!---->`);
					_push(`<!--[-->`);
					ssrRenderList(contactLinks.value, ([label, href]) => {
						_push(`<p data-v-6b1c19fc><a${ssrRenderAttr("href", href)} rel="noopener noreferrer" target="_blank" data-v-6b1c19fc>${ssrInterpolate(label)}</a></p>`);
					});
					_push(`<!--]-->`);
					if (unref(websiteSettings).contact.phone) _push(`<p data-v-6b1c19fc><a${ssrRenderAttr("href", "tel:" + unref(websiteSettings).contact.phone)} data-v-6b1c19fc>${ssrInterpolate(unref(websiteSettings).contact.phone)}</a></p>`);
					else _push(`<!---->`);
					_push(`</section>`);
				} else _push(`<!---->`);
				_push(`<!--]-->`);
			});
			_push(`<!--]--><section class="help-strip" data-v-6b1c19fc>`);
			_push(ssrRenderComponent(unref(ShieldCheck), { size: 28 }, null, _parent));
			_push(`<div data-v-6b1c19fc><h2 data-v-6b1c19fc>${ssrInterpolate(_ctx.$t("common.faq"))} · ${ssrInterpolate(_ctx.$t("storefront.031"))}</h2><p data-v-6b1c19fc>${ssrInterpolate(_ctx.$t("storefront.032"))}</p></div>`);
			_push(ssrRenderComponent(_component_LocaleLink, { to: "/faq" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`${ssrInterpolate(_ctx.$t("common.faq"))}`);
					else return [createTextVNode(toDisplayString$1(_ctx.$t("common.faq")), 1)];
				}),
				_: 1
			}, _parent));
			_push(ssrRenderComponent(_component_LocaleLink, { to: "/help" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(`${ssrInterpolate(_ctx.$t("common.help"))} `);
						_push(ssrRenderComponent(unref(ArrowRight), { size: 17 }, null, _parent, _scopeId));
					} else return [createTextVNode(toDisplayString$1(_ctx.$t("common.help")) + " ", 1), createVNode(unref(ArrowRight), { size: 17 })];
				}),
				_: 1
			}, _parent));
			_push(ssrRenderComponent(unref(Sparkles), {
				size: 24,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`</section><aside class="design-preview-entry" data-v-6b1c19fc>`);
			_push(ssrRenderComponent(_component_LocaleLink, { to: "/preview" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(`${ssrInterpolate(unref(locale) === "th" ? "ทดลองหน้าตา SocialOne" : "Explore the design preview")} `);
						_push(ssrRenderComponent(unref(ArrowRight), {
							size: 16,
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
					} else return [createTextVNode(toDisplayString$1(unref(locale) === "th" ? "ทดลองหน้าตา SocialOne" : "Explore the design preview") + " ", 1), createVNode(unref(ArrowRight), {
						size: 16,
						"aria-hidden": "true"
					})];
				}),
				_: 1
			}, _parent));
			_push(`</aside><!--]-->`);
		};
	}
});
// src/pages/Storefront.vue
var _sfc_setup = Storefront_vue_vue_type_script_setup_true_lang_default.setup;
Storefront_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/Storefront.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var Storefront_default = /*#__PURE__*/ _plugin_vue_export_helper_default(Storefront_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-6b1c19fc"]]);
var business_pages_default = {
	about: {
		"title": "เกี่ยวกับ SocialOne",
		"description": "ข้อมูลธุรกิจและบริการ SocialOne",
		"pending": "ข้อมูลผู้ประกอบการและขอบเขตบริการอยู่ระหว่างการตรวจสอบ"
	},
	contact: {
		"title": "ติดต่อเรา",
		"description": "ช่องทางติดต่อและการช่วยเหลือ",
		"pending": "ช่องทางติดต่อเพิ่มเติมอยู่ระหว่างการยืนยัน"
	},
	"policies/terms": {
		"title": "ข้อกำหนดการให้บริการ",
		"description": "ข้อกำหนดการให้บริการ SocialOne",
		"pending": "ข้อกำหนดฉบับเผยแพร่ยังอยู่ระหว่างการตรวจสอบ"
	},
	"policies/privacy": {
		"title": "นโยบายความเป็นส่วนตัว",
		"description": "ข้อมูลเกี่ยวกับความเป็นส่วนตัวและข้อมูลบัญชี",
		"pending": "รายละเอียดผู้ควบคุมข้อมูล วัตถุประสงค์ ผู้รับข้อมูล และระยะเก็บรักษาอยู่ระหว่างการยืนยัน"
	},
	"policies/cookies": {
		"title": "คุกกี้และตัวเลือกในเบราว์เซอร์",
		"description": "คุกกี้เซสชันและตัวเลือกภาษา/ธีมในเบราว์เซอร์",
		"pending": "รายการคุกกี้และผู้ให้บริการอยู่ระหว่างการตรวจสอบ"
	},
	"policies/refunds": {
		"title": "นโยบายคืนเงิน",
		"description": "ข้อมูลนโยบายคืนเงิน",
		"pending": "สิทธิและขั้นตอนคืนเงินยังอยู่ระหว่างการยืนยัน"
	},
	"policies/warranty": {
		"title": "นโยบายการรับประกัน",
		"description": "ข้อมูลนโยบายการรับประกัน",
		"pending": "เงื่อนไขการรับประกันรายสินค้าอยู่ระหว่างการยืนยัน"
	},
	"policies/payments": {
		"title": "เงื่อนไขการชำระเงิน",
		"description": "ข้อมูลเกี่ยวกับช่องทางและเงื่อนไขการชำระเงิน",
		"pending": "ผู้รับชำระ ช่องทาง สกุลเงิน ค่าธรรมเนียม และเงื่อนไขอยู่ระหว่างการยืนยัน"
	},
	"policies/game-code-delivery": {
		"title": "นโยบายการจัดส่งรหัสเกม",
		"description": "ข้อมูลนโยบายการจัดส่งรหัสเกม",
		"pending": "แหล่งสินค้า สิทธิจำหน่าย และขั้นตอนจัดส่งอยู่ระหว่างการยืนยัน"
	}
};
// src/services/market.ts
var isValidShopSku = (value) => typeof value === "string" && /^[A-Z0-9][A-Z0-9_-]{1,39}$/.test(value);
var productCategories = {
	redeem: "shop.categoriesRedeem",
	license: "shop.categoriesLicense",
	gift: "shop.categoriesGift"
};
var thaiDate = (date) => new Date(date).toLocaleString(displayLocale(), {
	dateStyle: "medium",
	timeStyle: "short",
	timeZone: "Asia/Bangkok"
});
// src/app-factory.ts
var storefrontBase = "/v4";
var thaiPrefix = "/th";
var rootLocation = /^\/(?=[?#]|$)/;
function storefrontLocation(url) {
	const path = url.replace(/^\/v4(?=\/|[?#]|$)/i, "");
	if (!path || path.startsWith("?") || path.startsWith("#")) return "/" + path;
	return path.startsWith("/") ? path : "/" + path;
}
function createStorefrontHistory() {
	const history = createWebHistory("/");
	const createHref = (to) => storefrontBase + to;
	return {
		...history,
		base: storefrontBase,
		get location() {
			return storefrontLocation(history.location);
		},
		get state() {
			return history.state;
		},
		createHref,
		push(to, data) {
			history.push(createHref(to), data);
		},
		replace(to, data) {
			const alias = to.slice(3);
			const rootAlias = rootLocation.test(storefrontLocation(history.location)) && to.startsWith(thaiPrefix) && rootLocation.test(alias);
			history.replace(rootAlias ? alias : createHref(to), data);
		},
		listen(callback) {
			return history.listen((to, from, info) => callback(storefrontLocation(to), storefrontLocation(from), info));
		}
	};
}
async function createApplication(url, snapshot, server = false, browserLocation = url) {
	const code = localeCode(url.split(/[/?#]/)[1]);
	const urlPath = (url.split(/[?#]/)[0] || "/").replace(/^\/v4(?=\/|$)/i, "");
	const explicitLocale = !!locales$1.find((item) => item.code === urlPath.split("/")[1]?.toLowerCase())?.code;
	const rootHome = stripLocale(urlPath) === "/";
	const previewEntry = /^\/preview(?:\/|$)/.test(stripLocale(urlPath));
	const browserPath = browserLocation.split(/[?#]/)[0] || "/";
	const actualRoot = rootLocation.test(browserPath);
	const savedLocale = !server ? storedLocale() : void 0;
	const preserveThaiRoot = !server && !explicitLocale && rootHome && actualRoot && snapshot?.locale === "th";
	const initialLocaleImplicit = !server && !explicitLocale && (!preserveThaiRoot || !!savedLocale);
	let websiteLocale = "th";
	if (initialLocaleImplicit && !savedLocale && !previewEntry) try {
		websiteLocale = (await loadWebsiteSettings(true)).appearance.default_locale;
	} catch {
		websiteLocale = "th";
	}
	const preferredLocale = savedLocale || websiteLocale;
	const gamePage = () => import("./assets/Games-RSOI0ZE3.js");
	if (!server && /^\/games\/?(?:[?#]|$)/.test(stripLocale(url))) {
		gamePage().catch(() => void 0);
		import("./assets/PublicCatalog-DERmsZqG.js").then((n) => n.n).catch(() => void 0);
	}
	const initialIdentity = !server && !snapshot && !previewEntry ? api("me") : void 0;
	initialIdentity?.catch(() => void 0);
	const i18n = await makeI18n(code);
	const pinia = createPinia();
	const publicData = shallowRef(snapshot);
	let initialNavigation = true;
	const appProps = {
		initialIdentity,
		initialLocale: preferredLocale,
		initialLocaleImplicit
	};
	const app = snapshot || server ? createSSRApp(App_default, appProps) : createApp(App_default, appProps);
	const shell = defineComponent({ setup: () => () => h(RouterView) });
	const account = { account: true };
	const customer = {
		account: true,
		customer: true
	};
	const accountPage = () => import("./assets/CustomerAccount-CC0lnjg6.js");
	const myAccountPage = () => import("./assets/MyAccount-DPmLyhJG.js");
	const historyPage = () => import("./assets/CustomerHistory-DZZOQZmr.js");
	const router = createRouter({
		history: server ? createMemoryHistory(storefrontBase) : createStorefrontHistory(),
		routes: [{
			path: "/:locale(" + locales$1.map((x) => x.code).join("|") + ")?",
			component: shell,
			children: [
				{
					path: "",
					component: Storefront_default
				},
				{
					path: "preview/:section?/:page?",
					component: () => import("./assets/PreviewExperience-CFKi9bBW.js").then((n) => n.t),
					meta: { preview: true }
				},
				{
					path: "shop/:sku",
					component: () => import("./assets/DocumentDetail-DWRw1ky9.js"),
					props: { domain: "shop" }
				},
				{
					path: "offers/gear",
					component: () => import("./assets/AffiliateMarketplace-4KGlLu44.js"),
					props: { market: "gear" }
				},
				{
					path: "offers/membership",
					component: () => import("./assets/AffiliateMarketplace-4KGlLu44.js"),
					props: { market: "membership" }
				},
				{
					path: "game-accounts",
					component: () => import("./assets/GameAccounts-C65JyAye.js")
				},
				{
					path: "news/:slug",
					component: () => import("./assets/DocumentDetail-DWRw1ky9.js"),
					props: { domain: "news" }
				},
				{
					path: "pages",
					component: PublishedPages_default,
					props: { mode: "listing" }
				},
				{
					path: "pages/:slug",
					component: PublishedPages_default
				},
				{
					path: "games/:id",
					component: () => import("./assets/GameDetail-D1pIPRc3.js")
				},
				{
					path: "events",
					component: () => import("./assets/EventCalendar-CYJoQ1qL.js")
				},
				{
					path: "account",
					component: myAccountPage,
					meta: {
						...customer,
						unifiedAccount: true
					}
				},
				{
					path: "login",
					component: Storefront_default
				},
				{
					path: "register",
					component: Storefront_default
				},
				{
					path: "recovery",
					component: () => import("./assets/CustomerRecovery-Dx-FUUXP.js")
				},
				...[
					["dashboard", ""],
					["profile", "#personal"],
					["settings", "#settings"],
					["security", "#security"],
					["sessions", "#devices"],
					["change-password", "#password"]
				].map(([path, section]) => ({
					path,
					meta: customer,
					redirect: (to) => ({
						path: localizedPath("/account", String(to.params.locale || snapshot?.locale || savedLocale || websiteLocale || "th")),
						query: to.query,
						hash: to.hash || section || ""
					})
				})),
				{
					path: "membership",
					component: accountPage,
					props: { page: "membership" },
					meta: customer
				},
				{
					path: "deposit",
					component: () => import("./assets/CustomerDeposit-BZWJk0On.js"),
					meta: customer
				},
				{
					path: "cart",
					component: () => import("./assets/ShopCart-DD0j17TI.js").then((n) => n.n),
					props: { standalone: true },
					meta: customer
				},
				{
					path: "wishlist",
					component: () => import("./assets/CustomerSaved-DY9HbJ5W.js"),
					props: { page: "wishlist" },
					meta: customer
				},
				{
					path: "followed-games",
					component: () => import("./assets/CustomerSaved-DY9HbJ5W.js"),
					props: { page: "followedGames" },
					meta: customer
				},
				{
					path: "shop",
					component: () => import("./assets/Shop-u_aPCaj5.js")
				},
				{
					path: "news",
					component: () => import("./assets/Content-Cvk5vcWc.js"),
					props: { section: "news" }
				},
				{
					path: "skins",
					component: () => import("./assets/Content-Cvk5vcWc.js"),
					props: { section: "skins" }
				},
				{
					path: "promotions",
					component: () => import("./assets/Content-Cvk5vcWc.js"),
					props: { section: "promotions" }
				},
				{
					path: "help",
					component: () => import("./assets/Help-D2uR1p2I.js")
				},
				{
					path: "support",
					component: () => import("./assets/SupportDesk-CuGdEqNG.js").then((n) => n.n),
					props: { standalone: true },
					meta: customer
				},
				...["policies", ...Object.keys(business_pages_default)].map((path) => ({
					path,
					component: () => import("./assets/BusinessPages-Bc-iZfID.js")
				})),
				{
					path: "faq",
					component: () => import("./assets/Help-D2uR1p2I.js")
				},
				{
					path: "knowledge",
					component: () => import("./assets/Help-D2uR1p2I.js")
				},
				{
					path: "guides",
					component: () => import("./assets/Help-D2uR1p2I.js")
				},
				{
					path: "guides/:slug",
					component: () => import("./assets/Help-D2uR1p2I.js")
				},
				{
					path: "game-guides",
					component: () => import("./assets/Help-D2uR1p2I.js")
				},
				{
					path: "payment-guides",
					component: () => import("./assets/Help-D2uR1p2I.js")
				},
				{
					path: "purchases",
					component: () => import("./assets/MyMarket-Cw8IDqqI.js"),
					props: { page: "purchases" },
					meta: customer
				},
				{
					path: "notifications",
					component: () => import("./assets/MyMarket-Cw8IDqqI.js"),
					props: { page: "notifications" },
					meta: account
				},
				{
					path: "history",
					component: historyPage,
					props: { category: "orders" },
					meta: customer
				},
				{
					path: "history/:kind(social|game|shop)/:id(\\d+)",
					component: () => import("./assets/CustomerOrder-mijVwFzX.js"),
					meta: customer
				},
				{
					path: "payments",
					component: historyPage,
					props: { category: "payments" },
					meta: customer
				},
				{
					path: "refunds",
					component: historyPage,
					props: { category: "refunds" },
					meta: customer
				},
				{
					path: "admin-market",
					component: () => import("./assets/AdminMarket-D4c95PxL.js"),
					meta: account
				},
				{
					path: "admin/affiliate",
					component: () => import("./assets/AffiliateAdmin-3rLYPlRB.js"),
					meta: account
				},
				{
					path: "services",
					component: () => import("./assets/SocialCatalog-B0PLKLN2.js")
				},
				{
					path: "service-simulation",
					component: () => import("./assets/Portal-BAU6jEer.js"),
					props: { page: "services" },
					meta: account
				},
				{
					path: "orders",
					component: historyPage,
					props: {
						category: "orders",
						only: "social"
					},
					meta: customer
				},
				{
					path: "admin",
					component: () => import("./assets/AdminCenter-DgPvdeCv.js"),
					meta: account
				},
				{
					path: "wallet",
					component: historyPage,
					props: { category: "wallet" },
					meta: customer
				},
				{
					path: "games",
					component: gamePage
				},
				{
					path: "game-history",
					component: historyPage,
					props: {
						category: "orders",
						only: "game"
					},
					meta: customer
				},
				{
					path: ":pathMatch(.*)*",
					component: () => import("./assets/NotFound-BQpV2pWJ.js")
				}
			]
		}]
	});
	router.beforeEach(async (to, from) => {
		if (!to.params.locale && to.matched.length > 1) {
			const preferred = from.params.locale || initialNavigation && snapshot?.locale || savedLocale || websiteLocale || "th";
			return {
				path: localizedPath(to.path, String(preferred)),
				query: to.query,
				hash: to.hash,
				replace: true
			};
		}
		const code = localeCode(to.params.locale);
		if (to.params.locale && to.params.locale !== code) return {
			path: localizedPath(to.path, code),
			query: to.query,
			hash: to.hash,
			replace: true
		};
		if (!i18n.global.availableLocales.includes(code)) i18n.global.setLocaleMessage(code, await messagesFor(code));
		if (!server && !(initialNavigation && snapshot)) {
			const path = stripLocale(to.path).replace(/^\//, "").split("/").map((segment) => {
				try {
					return decodeURIComponent(segment);
				} catch {
					return segment;
				}
			}).join("/");
			const kind = path.split("/")[0] || "";
			if (Object.hasOwn(business_pages_default, path) || [
				"",
				"games",
				"services",
				"shop",
				"offers",
				"game-accounts",
				"promotions",
				"news",
				"skins",
				"events",
				"help",
				"faq",
				"knowledge",
				"guides",
				"game-guides",
				"payment-guides"
			].includes(kind)) try {
				const snapshotQuery = new URLSearchParams({
					locale: code,
					path
				});
				if (to.query.source_ref === "1" && /^(games|news|shop)\/[^/]+$/.test(path)) snapshotQuery.set("source_ref", "1");
				if (path === "shop" && to.query.exact_sku === "1" && isValidShopSku(to.query.q)) snapshotQuery.set("shop_sku", to.query.q);
				const data = await api("market/render-snapshot?" + snapshotQuery);
				if (data.redirect && data.redirect.target_path !== "/v4" + to.path) {
					initialNavigation = false;
					return {
						path: data.redirect.target_path.slice(3),
						replace: true
					};
				}
				if (data.canonical_path !== void 0 && data.canonical_path !== path) {
					initialNavigation = false;
					const query = snapshotQuery.has("source_ref") ? {
						...to.query,
						source_ref: void 0
					} : to.query;
					return {
						path: "/" + code + "/" + data.canonical_path.split("/").map(encodeURIComponent).join("/"),
						query,
						hash: to.hash,
						replace: true
					};
				}
				pendingSnapshots.set(to, data);
			} catch {
				pendingSnapshots.set(to, void 0);
			}
			else pendingSnapshots.set(to, void 0);
		}
	});
	const pendingSnapshots = /* @__PURE__ */ new WeakMap();
	router.afterEach((to, _from, failure) => {
		if (failure) return;
		const code = localeCode(to.params.locale);
		i18n.global.locale.value = code;
		if (pendingSnapshots.has(to)) publicData.value = pendingSnapshots.get(to);
		initialNavigation = false;
		if (!server) {
			const selected = locales$1.find((x) => x.code === code);
			document.documentElement.lang = selected.htmlLang;
			document.documentElement.dir = selected.dir;
		}
	});
	app.use(pinia).use(router).use(i18n);
	app.component("LocaleLink", LocaleLink_default);
	app.provide(PublicKey, publicData);
	if (snapshot || server) useSession(pinia).checked = true;
	await router.push(url);
	await router.isReady();
	return {
		app,
		router,
		i18n,
		pinia
	};
}
// src/services/business-content.ts
function businessMeta(path) {
	if (!Object.hasOwn(business_pages_default, path)) return void 0;
	return business_pages_default[path];
}
// src/entry-server.ts
async function render(url, snapshot, context = {}) {
	const { app } = await createApplication(url, snapshot, true);
	return renderToString(app, context);
}
export { localizedPath as $, normalizeWebsiteSettings as A, sampleLabel as B, render$5 as C, AuthPasswordInput_default as D, authExtraCopy as E, catalogGameIdForSample as F, _plugin_vue_export_helper_default as G, syncedPackagesLabel as H, featuredGamesWithArt as I, displayLocale as J, LocaleLink_default as K, resolveGameArt as L, useRecentShopViews as M, matchesSocialOfferSearch as N, OfficialGameLogo_default as O, publicDetailRoute as P, locales$1 as Q, resolveSampleGameArt as R, cn$1 as S, AuthLayout_default as T, unavailableLabel as U, syncLabel as V, myAccountCopy as W, requestError as X, money as Y, localeCode as Z, EditorialSample_default as _, HomepageMarketsShowcase_default as a, useI18n as at, promotionStatus as b, businessMeta, workspacePlatforms as c, HomepageMarketCards_default as d, stripLocale as et, EmptyPanel_default as f, MediaCover_default as g, renderSlotFragments as h, business_pages_default as i, usePublicData as it, useSession as j, defaultWebsiteSettings as k, m03_hero_default as l, Primitive as m, productCategories as n, readDisplayTheme as nt, safeWorkspaceDestination as o, Button_default as p, api as q, thaiDate as r, render, remembersDisplay as rt, workspaceCategories as s, isValidShopSku as t, supportedLocale as tt, HomepageHero_default as u, contentStatus as v, GameArtCredits_default as w, useDuplicateGameNames as x, intersectsMonth as y, priceReviewLabel as z };
