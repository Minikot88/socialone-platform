import { renderToString } from "@vue/server-renderer";
import { createPinia, defineStore } from "pinia";
import { Comment, Fragment, Text, cloneVNode, computed, createApp, createBlock, createCommentVNode, createElementBlock, createElementVNode, createSSRApp, createTextVNode, createVNode, defineAsyncComponent, defineComponent, effectScope, getCurrentInstance as getCurrentInstance$1, getCurrentScope, h, inject, isRef, isVNode as isVNode$1, mergeProps, nextTick, normalizeClass, normalizeProps, normalizeStyle, onBeforeUnmount, onMounted, onScopeDispose, onUnmounted, openBlock, ref, renderList, renderSlot, resolveComponent, resolveDynamicComponent, shallowRef, toDisplayString as toDisplayString$1, toRaw, unref, useAttrs, useId, useSSRContext, watch, watchEffect, withCtx } from "vue";
import { RouterLink, RouterView, createMemoryHistory, createRouter, createWebHistory, useRoute, useRouter } from "vue-router";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrRenderAttr, ssrRenderAttrs, ssrRenderClass, ssrRenderComponent, ssrRenderList, ssrRenderSlot, ssrRenderVNode } from "vue/server-renderer";
import { ArrowRight, Bell, CalendarDays, CircleHelp, Gamepad2, Gift, LayoutDashboard, LogIn, Menu, Moon, PackageOpen, Radio, Search, ShieldCheck, ShoppingBag, Sparkles, Sun, Wallet } from "lucide-vue-next";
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
var create = (obj = null) => _create(obj);
var _globalThis;
var getGlobalThis = () => {
	return _globalThis || (_globalThis = typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : create());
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
				if (!isObject(des[key]) || isArray(des[key])) des[key] = create();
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
var compileCache = create();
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
	const modifiers = assign(create(), options.modifiers, getDefaultLinkedModifiers());
	const pluralRules = options.pluralRules || create();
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
var createResources = (locale) => ({ [locale]: create() });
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
	const options = create();
	const initialOverrides = create();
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
	const options = create();
	const initialOverrides = create();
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
	const escaped = create();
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
	const _named = options.named || create();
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
		["values"]: assign(create(), _list, _escaped || _named, hasPluralIndex ? {
			count: named("count"),
			n: named("n")
		} : {})
	};
	return ctx;
}
var NOOP_MESSAGE_FUNCTION = () => "";
var EMPTY_OPTIONS = Object.freeze(create());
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
		getOwn(messages, locale) || create()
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
	let message = create();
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
		message = getOwn(messages, targetLocale) || create();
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
	const options = create();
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
				if (!(subKeys[i] in currentObj)) currentObj[subKeys[i]] = create();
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
	const ret = isPlainObject(messages) ? messages : isArray(__i18n) ? create() : { [locale]: create() };
	if (isArray(__i18n)) __i18n.forEach((custom) => {
		if ("locale" in custom && "resource" in custom) {
			const { locale, resource } = custom;
			if (locale) {
				if (isUnsafeLocale(locale)) return;
				ret[locale] = getOwn(ret, locale) || create();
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
	let messages = isObject(options.messages) ? options.messages : create();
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
	}, create());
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
				const options = create();
				if (props.locale) options.locale = props.locale;
				if (props.plural !== void 0) options.plural = isString(props.plural) ? +props.plural : props.plural;
				const arg = getInterpolateArg(context, keys);
				return i18n[TranslateVNodeSymbol](props.keypath, arg, options);
			};
			const assignedAttrs = assign(create(), attrs);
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
			let overrides = create();
			if (props.locale) options.locale = props.locale;
			if (isString(props.format)) options.key = props.format;
			else if (isObject(props.format)) {
				if (isString(props.format.key)) options.key = props.format.key;
				overrides = Object.keys(props.format).reduce((options, prop) => {
					return slotKeys.includes(prop) ? assign(create(), options, { [prop]: props.format[prop] }) : options;
				}, create());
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
		const assignedAttrs = assign(create(), attrs);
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
function remembersDisplay() {
	try {
		return localStorage.getItem(preferenceKey) === "allow";
	} catch {
		return false;
	}
}
// src/i18n.ts
var locales = manifest_default;
var packs = /* #__PURE__ */ Object.assign({
	"./locales/ar/app.json": () => import("./assets/app-uk7f-ke3.js"),
	"./locales/ar/common.json": () => import("./assets/common-MpiwEOJt.js"),
	"./locales/ar/customer.json": () => import("./assets/customer-CjZ7vQj8.js"),
	"./locales/ar/errors.json": () => import("./assets/errors-B5YjElah.js"),
	"./locales/ar/help.json": () => import("./assets/help-DycBgPLn.js"),
	"./locales/ar/shop.json": () => import("./assets/shop-BODaII_0.js"),
	"./locales/ar/shopCart.json": () => import("./assets/shopCart-ClofYER6.js"),
	"./locales/ar/storefront.json": () => import("./assets/storefront-BBri6l-z.js"),
	"./locales/ar/ui.json": () => import("./assets/ui-C-DenRtQ.js"),
	"./locales/ar/validation.json": () => import("./assets/validation-BvGcFuHs.js"),
	"./locales/de/app.json": () => import("./assets/app-CvqPQMF1.js"),
	"./locales/de/common.json": () => import("./assets/common-C7EUaKbg.js"),
	"./locales/de/customer.json": () => import("./assets/customer-93GlYLfU.js"),
	"./locales/de/errors.json": () => import("./assets/errors-D7gVtS6F.js"),
	"./locales/de/help.json": () => import("./assets/help-Cimk0p8F.js"),
	"./locales/de/shop.json": () => import("./assets/shop-CagBqS06.js"),
	"./locales/de/shopCart.json": () => import("./assets/shopCart-B_vmZZR1.js"),
	"./locales/de/storefront.json": () => import("./assets/storefront-1Kvp7UpQ.js"),
	"./locales/de/ui.json": () => import("./assets/ui-DZIr2_GX.js"),
	"./locales/de/validation.json": () => import("./assets/validation-D8XfOuoQ.js"),
	"./locales/en/admin.json": () => import("./assets/admin-BHRFog-i.js"),
	"./locales/en/app.json": () => import("./assets/app-BqfOQ49k.js"),
	"./locales/en/common.json": () => import("./assets/common-Cmw-ErCr.js"),
	"./locales/en/customer.json": () => import("./assets/customer-CRgIL2PJ.js"),
	"./locales/en/errors.json": () => import("./assets/errors-k4cTmI4p.js"),
	"./locales/en/help.json": () => import("./assets/help-CeP_OQSw.js"),
	"./locales/en/notifications.json": () => import("./assets/notifications-CvD0YJyk.js"),
	"./locales/en/shop.json": () => import("./assets/shop-D3km07Ib.js"),
	"./locales/en/shopCart.json": () => import("./assets/shopCart-Bv06lUky.js"),
	"./locales/en/storefront.json": () => import("./assets/storefront-B8OjtC17.js"),
	"./locales/en/ui.json": () => import("./assets/ui-DNb4iJzq.js"),
	"./locales/en/validation.json": () => import("./assets/validation--Mw1pt86.js"),
	"./locales/es/app.json": () => import("./assets/app-BkK2MHou.js"),
	"./locales/es/common.json": () => import("./assets/common-6kjOkDVs.js"),
	"./locales/es/customer.json": () => import("./assets/customer-DQE0f1-F.js"),
	"./locales/es/errors.json": () => import("./assets/errors-DRbB2Wrg.js"),
	"./locales/es/help.json": () => import("./assets/help-AqJSuILt.js"),
	"./locales/es/shop.json": () => import("./assets/shop-CkTAFipi.js"),
	"./locales/es/shopCart.json": () => import("./assets/shopCart-DcSVNrAb.js"),
	"./locales/es/storefront.json": () => import("./assets/storefront-C2NnNHF5.js"),
	"./locales/es/ui.json": () => import("./assets/ui-DNdpU4aZ.js"),
	"./locales/es/validation.json": () => import("./assets/validation-BPV7a8ST.js"),
	"./locales/fr/app.json": () => import("./assets/app-mCi_r5bF.js"),
	"./locales/fr/common.json": () => import("./assets/common-BcE24NF5.js"),
	"./locales/fr/customer.json": () => import("./assets/customer-D5QSEA9C.js"),
	"./locales/fr/errors.json": () => import("./assets/errors-lijSchZ0.js"),
	"./locales/fr/help.json": () => import("./assets/help-D6v57iIP.js"),
	"./locales/fr/shop.json": () => import("./assets/shop-BZSJfShr.js"),
	"./locales/fr/shopCart.json": () => import("./assets/shopCart-DCRFP7ge.js"),
	"./locales/fr/storefront.json": () => import("./assets/storefront-QuOJ0rn-.js"),
	"./locales/fr/ui.json": () => import("./assets/ui-DfM_SsZu.js"),
	"./locales/fr/validation.json": () => import("./assets/validation-Q9xcRAU8.js"),
	"./locales/id/app.json": () => import("./assets/app-BXajyuhM.js"),
	"./locales/id/common.json": () => import("./assets/common-1bpT8Nyn.js"),
	"./locales/id/customer.json": () => import("./assets/customer-DyF9oI-9.js"),
	"./locales/id/errors.json": () => import("./assets/errors-BiW61ftP.js"),
	"./locales/id/help.json": () => import("./assets/help-oMI3aYFi.js"),
	"./locales/id/shop.json": () => import("./assets/shop-3cJgfpDc.js"),
	"./locales/id/shopCart.json": () => import("./assets/shopCart-Dw4i63sy.js"),
	"./locales/id/storefront.json": () => import("./assets/storefront-D7HAIjCS.js"),
	"./locales/id/ui.json": () => import("./assets/ui-IzP0ImcU.js"),
	"./locales/id/validation.json": () => import("./assets/validation-0A89XGmR.js"),
	"./locales/ja/app.json": () => import("./assets/app-6tIqPvje.js"),
	"./locales/ja/common.json": () => import("./assets/common-BXgJcoL7.js"),
	"./locales/ja/customer.json": () => import("./assets/customer-ZP2nytmQ.js"),
	"./locales/ja/errors.json": () => import("./assets/errors-BLFSmqow.js"),
	"./locales/ja/help.json": () => import("./assets/help-C51hRkrm.js"),
	"./locales/ja/shop.json": () => import("./assets/shop-D8rfJcOb.js"),
	"./locales/ja/shopCart.json": () => import("./assets/shopCart-d2H504dk.js"),
	"./locales/ja/storefront.json": () => import("./assets/storefront-CDULNzdR.js"),
	"./locales/ja/ui.json": () => import("./assets/ui-Buv6hzL6.js"),
	"./locales/ja/validation.json": () => import("./assets/validation-F64VkjNT.js"),
	"./locales/ko/app.json": () => import("./assets/app-CQwoj8jk.js"),
	"./locales/ko/common.json": () => import("./assets/common-CIjTCWsv.js"),
	"./locales/ko/customer.json": () => import("./assets/customer--eYT-aX_.js"),
	"./locales/ko/errors.json": () => import("./assets/errors-DPHSsOMk.js"),
	"./locales/ko/help.json": () => import("./assets/help-D1uTc_VI.js"),
	"./locales/ko/shop.json": () => import("./assets/shop-DQkRGHSO.js"),
	"./locales/ko/shopCart.json": () => import("./assets/shopCart-Cmp1LZuG.js"),
	"./locales/ko/storefront.json": () => import("./assets/storefront-GBer0cz2.js"),
	"./locales/ko/ui.json": () => import("./assets/ui-CBxCHq-V.js"),
	"./locales/ko/validation.json": () => import("./assets/validation-rwWVzDI4.js"),
	"./locales/ms/app.json": () => import("./assets/app-FBZfYR3L.js"),
	"./locales/ms/common.json": () => import("./assets/common-DtfOZtXI.js"),
	"./locales/ms/customer.json": () => import("./assets/customer-C3nmDf_5.js"),
	"./locales/ms/errors.json": () => import("./assets/errors-BYEK8ang.js"),
	"./locales/ms/help.json": () => import("./assets/help-C2t9UqAU.js"),
	"./locales/ms/shop.json": () => import("./assets/shop-CZ09gnoB.js"),
	"./locales/ms/shopCart.json": () => import("./assets/shopCart-NpBJuWye.js"),
	"./locales/ms/storefront.json": () => import("./assets/storefront-DOrCfuG4.js"),
	"./locales/ms/ui.json": () => import("./assets/ui-ByMmXFpG.js"),
	"./locales/ms/validation.json": () => import("./assets/validation-ZVxzVLsc.js"),
	"./locales/pt/app.json": () => import("./assets/app-SxT95ig1.js"),
	"./locales/pt/common.json": () => import("./assets/common-BMRDnHKO.js"),
	"./locales/pt/customer.json": () => import("./assets/customer-CGp5za2F.js"),
	"./locales/pt/errors.json": () => import("./assets/errors-bLOMsJlQ.js"),
	"./locales/pt/help.json": () => import("./assets/help-kxJiji4R.js"),
	"./locales/pt/shop.json": () => import("./assets/shop-Z_ZwQFpO.js"),
	"./locales/pt/shopCart.json": () => import("./assets/shopCart-zoAxnUbZ.js"),
	"./locales/pt/storefront.json": () => import("./assets/storefront-DwUMLIQx.js"),
	"./locales/pt/ui.json": () => import("./assets/ui-Cimqfu2F.js"),
	"./locales/pt/validation.json": () => import("./assets/validation-D-a3fK8d.js"),
	"./locales/th/account.json": () => import("./assets/account-18FQfHdX.js"),
	"./locales/th/admin.json": () => import("./assets/admin-CAwoWUex.js"),
	"./locales/th/adminMarket.json": () => import("./assets/adminMarket-DEY1rTwF.js"),
	"./locales/th/app.json": () => import("./assets/app-BbtDSYbG.js"),
	"./locales/th/assetManager.json": () => import("./assets/assetManager-q7SA19fA.js"),
	"./locales/th/businessPages.json": () => import("./assets/businessPages-CzbcwgvD.js"),
	"./locales/th/common.json": () => import("./assets/common-C3p2dlHq.js"),
	"./locales/th/content.json": () => import("./assets/content-D1ellQiV.js"),
	"./locales/th/customer.json": () => import("./assets/customer-D8GE5Hwj.js"),
	"./locales/th/emptyPanel.json": () => import("./assets/emptyPanel-B6sWj_Xr.js"),
	"./locales/th/errors.json": () => import("./assets/errors-BEGfVnKm.js"),
	"./locales/th/eventCalendar.json": () => import("./assets/eventCalendar-Be_XVtyn.js"),
	"./locales/th/gameDetail.json": () => import("./assets/gameDetail-DvH-V85N.js"),
	"./locales/th/games.json": () => import("./assets/games-DUYQpdpM.js"),
	"./locales/th/help.json": () => import("./assets/help-Bceaec4e.js"),
	"./locales/th/myMarket.json": () => import("./assets/myMarket-nzH-YXRh.js"),
	"./locales/th/notifications.json": () => import("./assets/notifications-y-1vq_bX.js"),
	"./locales/th/portal.json": () => import("./assets/portal-Bjhe09RK.js"),
	"./locales/th/providerCatalog.json": () => import("./assets/providerCatalog-C1DwCi0p.js"),
	"./locales/th/publicCatalog.json": () => import("./assets/publicCatalog-ZHTzXcKx.js"),
	"./locales/th/shop.json": () => import("./assets/shop-Bqh4jz8d.js"),
	"./locales/th/shopCart.json": () => import("./assets/shopCart-BoEpmgL8.js"),
	"./locales/th/shopFinance.json": () => import("./assets/shopFinance-Ciuc0JBX.js"),
	"./locales/th/socialCatalog.json": () => import("./assets/socialCatalog-_AD2fVTc.js"),
	"./locales/th/socialCatalogAdmin.json": () => import("./assets/socialCatalogAdmin-blDYSzgw.js"),
	"./locales/th/storefront.json": () => import("./assets/storefront-DOskdHpE.js"),
	"./locales/th/supportDesk.json": () => import("./assets/supportDesk-DH3KMjlB.js"),
	"./locales/th/ui.json": () => import("./assets/ui-Du9tWbZp.js"),
	"./locales/th/validation.json": () => import("./assets/validation-D5S7MGpd.js"),
	"./locales/th/walletDeposits.json": () => import("./assets/walletDeposits-CQdYTFT_.js"),
	"./locales/vi/app.json": () => import("./assets/app-B8lDyZ2D.js"),
	"./locales/vi/common.json": () => import("./assets/common-Cb_rM48q.js"),
	"./locales/vi/customer.json": () => import("./assets/customer-pOznyMRq.js"),
	"./locales/vi/errors.json": () => import("./assets/errors-RkQeiRZ1.js"),
	"./locales/vi/help.json": () => import("./assets/help-DDp-K0Ao.js"),
	"./locales/vi/shop.json": () => import("./assets/shop-C0K76BRn.js"),
	"./locales/vi/shopCart.json": () => import("./assets/shopCart-BXruAHnD.js"),
	"./locales/vi/storefront.json": () => import("./assets/storefront-CxlYJkrz.js"),
	"./locales/vi/ui.json": () => import("./assets/ui-DqRecyEi.js"),
	"./locales/vi/validation.json": () => import("./assets/validation--g5mIyhw.js"),
	"./locales/zh-hans/app.json": () => import("./assets/app-VzCkf8hA.js"),
	"./locales/zh-hans/common.json": () => import("./assets/common-jm1gPRsE.js"),
	"./locales/zh-hans/customer.json": () => import("./assets/customer-ZclD6DYK.js"),
	"./locales/zh-hans/errors.json": () => import("./assets/errors-DzpT9yPX.js"),
	"./locales/zh-hans/help.json": () => import("./assets/help-3asMpNoD.js"),
	"./locales/zh-hans/shop.json": () => import("./assets/shop-AZ2lIuld.js"),
	"./locales/zh-hans/shopCart.json": () => import("./assets/shopCart-YyglFqtg.js"),
	"./locales/zh-hans/storefront.json": () => import("./assets/storefront-DL7BzSRz.js"),
	"./locales/zh-hans/ui.json": () => import("./assets/ui-CgDfYQBv.js"),
	"./locales/zh-hans/validation.json": () => import("./assets/validation-BOSEhlSU.js"),
	"./locales/zh-hant/app.json": () => import("./assets/app-CRRkV9tm.js"),
	"./locales/zh-hant/common.json": () => import("./assets/common-B0zJ4H3S.js"),
	"./locales/zh-hant/customer.json": () => import("./assets/customer-DavCVuob.js"),
	"./locales/zh-hant/errors.json": () => import("./assets/errors-BeOobqEf.js"),
	"./locales/zh-hant/help.json": () => import("./assets/help-BvR-UQsy.js"),
	"./locales/zh-hant/shop.json": () => import("./assets/shop-pvINO2vO.js"),
	"./locales/zh-hant/shopCart.json": () => import("./assets/shopCart-Cw0S48Sj.js"),
	"./locales/zh-hant/storefront.json": () => import("./assets/storefront-CWQ5VV4m.js"),
	"./locales/zh-hant/ui.json": () => import("./assets/ui-BzcvB11p.js"),
	"./locales/zh-hant/validation.json": () => import("./assets/validation-Dc_ucTwg.js")
});
function supportedLocale(value) {
	return typeof value === "string" ? locales.find((item) => item.code === value.toLowerCase())?.code : void 0;
}
var localeCode = (value) => supportedLocale(value) ?? "th";
var localePrefix = new RegExp("^/(" + locales.map((x) => x.code).join("|") + ")(?=/|[?#]|$)", "i");
var stripLocale = (path) => path.replace(localePrefix, "") || "/";
function localizedPath(path, locale) {
	return "/" + localeCode(locale) + (path === "/" ? "/" : stripLocale(path));
}
function storedLocale() {
	if (!remembersDisplay()) return void 0;
	try {
		return supportedLocale(localStorage.getItem("socialone-locale"));
	} catch {
		return;
	}
}
async function messagesFor(code) {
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
async function api(route, options) {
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
		const data = await response.json().catch(() => ({}));
		const source = typeof data.error === "string" ? data.error : void 0;
		throw new Error(await requestError(response.status, source), { cause: source });
	}
	return response.json();
}
async function requestError(status = 0, source) {
	const code = localeCode(document.documentElement.lang);
	if (code === "th" && source) return source;
	const messages = await messagesFor(code);
	if (status === 401) return messages.errors?.unauthorized;
	if (status === 403) return messages.errors?.forbidden;
	if (status === 404) return messages.common?.notFound;
	if (status === 429) return messages.errors?.rateLimited;
	if (status === 400 || status === 422) return messages.validation?.invalid;
	if (status === 409 && source) return source;
	return messages.common?.loadError;
}
var formatters = /* @__PURE__ */ new Map();
function displayLocale() {
	const code = getCurrentInstance$1()?.appContext.config.globalProperties.$i18n?.locale;
	return locales.find((x) => x.code === code)?.htmlLang || "th";
}
function money(satang) {
	const code = displayLocale();
	if (!formatters.has(code)) formatters.set(code, new Intl.NumberFormat(code, {
		style: "currency",
		currency: "THB"
	}));
	return formatters.get(code).format(satang / 100);
}
// src/stores/session.ts
var useSession = defineStore("session", {
	state: () => ({
		account: null,
		checked: false,
		unreadNotifications: 0
	}),
	actions: {
		async refreshUnreadNotifications() {
			const account = this.account;
			if (!account) {
				this.unreadNotifications = 0;
				return;
			}
			const { unread } = await api("market/notifications/unread");
			if (this.account === account) this.unreadNotifications = unread;
		},
		async refresh() {
			const result = await api("me");
			this.account = result.user;
			this.checked = true;
		},
		async login(email, password) {
			const result = await api("login", { body: {
				email,
				password
			} });
			this.account = result.user;
			this.checked = true;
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
		},
		async logout() {
			await api("logout", {
				body: {},
				csrf: this.account?.csrf
			});
			this.account = null;
			this.unreadNotifications = 0;
		}
	}
});
// src/public-data.ts
var PublicKey = Symbol("public-snapshot");
var usePublicData = () => inject(PublicKey, shallowRef());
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
		const search = ref("");
		const expanded = ref(false);
		const error = ref("");
		const switching = ref(false);
		const current = computed(() => locales.find((x) => x.code === locale.value));
		const pickerId = useId();
		ref();
		ref();
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<div${ssrRenderAttrs(mergeProps({ class: "language-control" }, _attrs))}><button type="button"${ssrRenderAttr("aria-expanded", expanded.value)}${ssrRenderAttr("aria-controls", unref(pickerId))}>${ssrInterpolate(current.value?.nativeName)} ▾ <span class="sr-only">${ssrInterpolate(unref(t)("common.chooseLanguage"))}</span></button>`);
			if (expanded.value) {
				_push(`<div${ssrRenderAttr("id", unref(pickerId))} class="language-picker"><label>${ssrInterpolate(unref(t)("common.languageSearch"))}<input${ssrRenderAttr("value", search.value)} type="search"></label><div class="language-list"><!--[-->`);
				ssrRenderList(unref(locales).filter((x) => (x.nativeName + x.code).toLocaleLowerCase().includes(search.value.toLocaleLowerCase())), (item) => {
					_push(`<button type="button"${ssrIncludeBooleanAttr(switching.value) ? " disabled" : ""}${ssrRenderAttr("aria-current", item.code === unref(locale) ? "true" : void 0)}><bdi${ssrRenderAttr("lang", item.htmlLang)}>${ssrInterpolate(item.nativeName)}</bdi> `);
					if (item.review === "preview") _push(`<small>${ssrInterpolate(unref(t)("common.preview"))}</small>`);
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
var _sfc_setup$10 = LanguageSwitcher_vue_vue_type_script_setup_true_lang_default.setup;
LanguageSwitcher_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/LanguageSwitcher.vue");
	return _sfc_setup$10 ? _sfc_setup$10(props, ctx) : void 0;
};
var LanguageSwitcher_default = LanguageSwitcher_vue_vue_type_script_setup_true_lang_default;
// src/components/CustomerNavigation.vue?vue&type=script&setup=true&lang.ts
var CustomerNavigation_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "CustomerNavigation",
	__ssrInlineRender: true,
	setup(__props) {
		const route = useRoute();
		const groups = [
			{
				icon: LayoutDashboard,
				links: [["dashboard", "dashboard"], ["notifications", "notifications"]]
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
				icon: ShieldCheck,
				links: [
					["profile", "profile"],
					["settings", "settings"],
					["security", "security"],
					["sessions", "sessions"],
					["change-password", "changePassword"]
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
				class: "customer-menu",
				"aria-label": _ctx.$t("customer.account")
			}, _attrs))}><!--[-->`);
			ssrRenderList(groups, (group) => {
				_push(`<div class="customer-menu-group">`);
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
						"aria-current": unref(stripLocale)(unref(route).path) === "/" + path ? "page" : void 0
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("customer." + key))}`);
							else return [createTextVNode(toDisplayString$1(_ctx.$t("customer." + key)), 1)];
						}),
						_: 2
					}, _parent));
				});
				_push(`<!--]--></div>`);
			});
			_push(`<!--]--></nav>`);
		};
	}
});
// src/components/CustomerNavigation.vue
var _sfc_setup$9 = CustomerNavigation_vue_vue_type_script_setup_true_lang_default.setup;
CustomerNavigation_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/CustomerNavigation.vue");
	return _sfc_setup$9 ? _sfc_setup$9(props, ctx) : void 0;
};
var CustomerNavigation_default = CustomerNavigation_vue_vue_type_script_setup_true_lang_default;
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
		return (_ctx, _push, _parent, _attrs) => {
			_push(ssrRenderComponent(unref(Toaster_default), mergeProps({
				class: unref(cn$1)("toaster group", props.class),
				style: {
					"--normal-bg": "var(--popover)",
					"--normal-text": "var(--popover-foreground)",
					"--normal-border": "var(--border)",
					"--border-radius": "var(--radius)"
				}
			}, props, _attrs), {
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
		};
	}
});
// src/components/ui/sonner/Sonner.vue
var _sfc_setup$8 = Sonner_vue_vue_type_script_setup_true_lang_default.setup;
Sonner_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/ui/sonner/Sonner.vue");
	return _sfc_setup$8 ? _sfc_setup$8(props, ctx) : void 0;
};
var Sonner_default = Sonner_vue_vue_type_script_setup_true_lang_default;
// src/components/SearchBreadcrumbs.vue?vue&type=script&setup=true&lang.ts
var SearchBreadcrumbs_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "SearchBreadcrumbs",
	__ssrInlineRender: true,
	setup(__props) {
		const route = useRoute();
		const snapshot = usePublicData();
		const { t, te } = useI18n();
		const crumbs = computed(() => stripLocale(route.path).split("/").filter(Boolean).map((part, index, all) => {
			const path = "/" + all.slice(0, index + 1).join("/");
			const key = "common." + part.replace(/-([a-z])/g, (_match, letter) => letter.toUpperCase());
			const data = index === all.length - 1 ? snapshot.value : void 0;
			const title = data?.guide?.title || data?.detail?.name || data?.detail?.title || data?.translation?.title || data?.heading;
			return {
				path,
				label: title ? String(title) : te(key) ? t(key) : part.replace(/[-_]/g, " ")
			};
		}));
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			if (crumbs.value.length) {
				_push(`<nav${ssrRenderAttrs(mergeProps({
					class: "breadcrumbs",
					"aria-label": unref(te)("ui.breadcrumbs") ? unref(t)("ui.breadcrumbs") : "Breadcrumb"
				}, _attrs))}>`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(t)("common.home"))}`);
						else return [createTextVNode(toDisplayString$1(unref(t)("common.home")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`<!--[-->`);
				ssrRenderList(crumbs.value, (crumb, index) => {
					_push(`<!--[--><span aria-hidden="true">/</span>`);
					if (index === crumbs.value.length - 1) _push(`<span aria-current="page">${ssrInterpolate(crumb.label)}</span>`);
					else _push(ssrRenderComponent(_component_LocaleLink, { to: crumb.path }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(crumb.label)}`);
							else return [createTextVNode(toDisplayString$1(crumb.label), 1)];
						}),
						_: 2
					}, _parent));
					_push(`<!--]-->`);
				});
				_push(`<!--]--></nav>`);
			} else _push(`<!---->`);
		};
	}
});
// src/components/SearchBreadcrumbs.vue
var _sfc_setup$7 = SearchBreadcrumbs_vue_vue_type_script_setup_true_lang_default.setup;
SearchBreadcrumbs_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/SearchBreadcrumbs.vue");
	return _sfc_setup$7 ? _sfc_setup$7(props, ctx) : void 0;
};
var SearchBreadcrumbs_default = SearchBreadcrumbs_vue_vue_type_script_setup_true_lang_default;
// src/App.vue?vue&type=script&setup=true&lang.ts
var App_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "App",
	__ssrInlineRender: true,
	setup(__props) {
		const PublicCatalog = defineAsyncComponent(() => import("./assets/PublicCatalog-CSrgYEnL.js"));
		const session = useSession();
		const route = useRoute();
		useRouter();
		const { t, locale } = useI18n();
		const currentPath = computed(() => stripLocale(route.path));
		const authPage = computed(() => ["/login", "/register"].includes(currentPath.value));
		const customerPage = computed(() => (route.meta.customer === true || currentPath.value === "/notifications") && session.account?.role === "customer");
		const email = ref("");
		const password = ref("");
		const name = ref("");
		const referral = ref("");
		const confirmation = ref("");
		const registering = ref(currentPath.value === "/register");
		const error = ref("");
		const busy = ref(false);
		const dark = ref(false);
		const searchQuery = ref("");
		const mobileMenu = ref(false);
		ref();
		watch(() => route.path, async () => {
			mobileMenu.value = false;
			registering.value = currentPath.value === "/register";
			await nextTick();
			document.querySelector("#main-content")?.focus();
		});
		const privatePage = computed(() => route.meta.account === true && !session.account);
		const navigation = [
			{
				href: "/",
				label: "home"
			},
			{
				href: "/games",
				label: "games"
			},
			{
				href: "/services",
				label: "services"
			},
			{
				href: "/shop",
				label: "shop"
			},
			{
				href: "/promotions",
				label: "promotions"
			},
			{
				href: "/news",
				label: "news"
			},
			{
				href: "/skins",
				label: "skins"
			},
			{
				href: "/help",
				label: "help"
			}
		];
		function applyTheme() {
			document.documentElement.dataset.theme = dark.value ? "dark" : "light";
			document.documentElement.classList.toggle("dark", dark.value);
		}
		async function initialize() {
			dark.value = remembersDisplay() && localStorage.getItem("socialone-theme") === "dark";
			applyTheme();
			error.value = "";
			try {
				await session.refresh();
			} catch (failure) {
				error.value = failure.message;
			}
		}
		let unreadTimer;
		function updateUnread() {
			if (!document.hidden) session.refreshUnreadNotifications().catch(() => void 0);
		}
		watch(() => session.account?.id, () => {
			session.unreadNotifications = 0;
			updateUnread();
		});
		onMounted(() => {
			initialize();
			unreadTimer = window.setInterval(updateUnread, 3e4);
			document.addEventListener("visibilitychange", updateUnread);
		});
		onUnmounted(() => {
			window.clearInterval(unreadTimer);
			document.removeEventListener("visibilitychange", updateUnread);
		});
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			const _component_RouterView = resolveComponent("RouterView");
			_push(`<!--[--><a class="skip-link" href="#main-content">${ssrInterpolate(_ctx.$t("ui.skipContent"))}</a><aside class="fixture-banner">${ssrInterpolate(_ctx.$t("app.001"))}</aside><header class="store-header"><div class="store-heading">`);
			_push(ssrRenderComponent(_component_LocaleLink, {
				class: "wordmark",
				to: "/"
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`<span class="brand-symbol" aria-hidden="true"${_scopeId}>S<span${_scopeId}>1</span></span><span${_scopeId}>Social<span class="brand-one"${_scopeId}>One</span></span>`);
					else return [createVNode("span", {
						class: "brand-symbol",
						"aria-hidden": "true"
					}, [createTextVNode("S"), createVNode("span", null, "1")]), createVNode("span", null, [createTextVNode("Social"), createVNode("span", { class: "brand-one" }, "One")])];
				}),
				_: 1
			}, _parent));
			_push(`<div class="account-links">`);
			_push(ssrRenderComponent(LanguageSwitcher_default, null, null, _parent));
			_push(`<button class="mobile-menu-toggle" type="button"${ssrRenderAttr("aria-expanded", mobileMenu.value)} aria-controls="site-navigation">`);
			_push(ssrRenderComponent(unref(Menu), {
				size: 19,
				"aria-hidden": "true"
			}, null, _parent));
			_push(` ${ssrInterpolate(unref(t)("common.menu"))}</button>`);
			if (unref(session).account?.role === "customer") _push(ssrRenderComponent(_component_LocaleLink, { to: "/wallet" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(ssrRenderComponent(unref(Wallet), {
							size: 16,
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
						_push(` ${ssrInterpolate(_ctx.$t("common.testWallet"))} · ${ssrInterpolate(unref(money)(unref(session).account.balance))}`);
					} else return [createVNode(unref(Wallet), {
						size: 16,
						"aria-hidden": "true"
					}), createTextVNode(" " + toDisplayString$1(_ctx.$t("common.testWallet")) + " · " + toDisplayString$1(unref(money)(unref(session).account.balance)), 1)];
				}),
				_: 1
			}, _parent));
			else _push(`<!---->`);
			if (unref(session).account) _push(ssrRenderComponent(_component_LocaleLink, {
				to: "/notifications",
				"aria-label": _ctx.$t("notifications.bell", { count: unref(session).unreadNotifications })
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(ssrRenderComponent(unref(Bell), {
							size: 20,
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
						if (unref(session).unreadNotifications) _push(`<span class="notification-count" aria-hidden="true"${_scopeId}>${ssrInterpolate(unref(session).unreadNotifications > 99 ? "99+" : unref(session).unreadNotifications)}</span>`);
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
			else _push(`<!---->`);
			_push(`<button class="icon-button" type="button"${ssrRenderAttr("aria-label", dark.value ? _ctx.$t("ui.lightMode") : _ctx.$t("ui.darkMode"))}>`);
			if (dark.value) _push(ssrRenderComponent(unref(Sun), {
				size: 19,
				"aria-hidden": "true"
			}, null, _parent));
			else _push(ssrRenderComponent(unref(Moon), {
				size: 19,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`</button>`);
			if (!unref(session).account) _push(ssrRenderComponent(_component_LocaleLink, { to: "/login" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(ssrRenderComponent(unref(LogIn), {
							size: 16,
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
						_push(` ${ssrInterpolate(unref(t)("common.login"))}`);
					} else return [createVNode(unref(LogIn), {
						size: 16,
						"aria-hidden": "true"
					}), createTextVNode(" " + toDisplayString$1(unref(t)("common.login")), 1)];
				}),
				_: 1
			}, _parent));
			else _push(`<button type="button">${ssrInterpolate(_ctx.$t("common.logout"))}</button>`);
			_push(`</div></div><div id="site-navigation" class="${ssrRenderClass({ "mobile-open": mobileMenu.value })}"><nav class="store-nav"${ssrRenderAttr("aria-label", _ctx.$t("ui.mainNavigation"))}><!--[-->`);
			ssrRenderList(navigation, (item) => {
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
			_push(`<!--]--></nav><form class="header-search" role="search"><label for="header-search-input"><span class="sr-only">${ssrInterpolate(_ctx.$t("app.002"))}</span>`);
			_push(ssrRenderComponent(unref(Search), {
				size: 17,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`</label><input id="header-search-input"${ssrRenderAttr("value", searchQuery.value)} type="search"${ssrRenderAttr("placeholder", _ctx.$t("app.003"))}><button type="submit"${ssrRenderAttr("aria-label", _ctx.$t("common.search"))}>`);
			_push(ssrRenderComponent(unref(Search), {
				size: 17,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`</button></form>`);
			if (unref(session).account) {
				_push(`<nav class="account-nav"${ssrRenderAttr("aria-label", _ctx.$t("ui.accountNavigation"))}><span>${ssrInterpolate(unref(session).account.name)}</span>`);
				if (unref(session).account.role === "customer") {
					_push(`<!--[-->`);
					_push(ssrRenderComponent(_component_LocaleLink, { to: "/dashboard" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("customer.dashboard"))}`);
							else return [createTextVNode(toDisplayString$1(_ctx.$t("customer.dashboard")), 1)];
						}),
						_: 1
					}, _parent));
					_push(ssrRenderComponent(_component_LocaleLink, { to: "/cart" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("customer.cart"))}`);
							else return [createTextVNode(toDisplayString$1(_ctx.$t("customer.cart")), 1)];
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
					_push(`<!--]-->`);
				}
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/events" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("common.events"))}`);
						else return [createTextVNode(toDisplayString$1(_ctx.$t("common.events")), 1)];
					}),
					_: 1
				}, _parent));
				if (unref(session).account.role === "customer") _push(ssrRenderComponent(_component_LocaleLink, { to: "/account" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("ui.accountBenefits"))}`);
						else return [createTextVNode(toDisplayString$1(_ctx.$t("ui.accountBenefits")), 1)];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				if (unref(session).account.role === "customer") _push(ssrRenderComponent(_component_LocaleLink, { to: "/support" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("app.004"))}`);
						else return [createTextVNode(toDisplayString$1(_ctx.$t("app.004")), 1)];
					}),
					_: 1
				}, _parent));
				else _push(`<a href="/legacy/">${ssrInterpolate(_ctx.$t("app.005"))}</a>`);
				_push(`</nav>`);
			} else _push(`<!---->`);
			_push(`</div></header><main id="main-content" tabindex="-1" class="${ssrRenderClass([{
				"admin-workspace": currentPath.value.startsWith("/admin"),
				"commerce-workspace": [
					"/shop",
					"/games",
					"/wallet"
				].includes(currentPath.value),
				"account-workspace": [
					"/account",
					"/history",
					"/purchases",
					"/notifications",
					"/orders",
					"/game-history"
				].includes(currentPath.value)
			}, "workspace"])}">`);
			if (unref(locale) !== "th") _push(`<p class="translation-notice">${ssrInterpolate(unref(t)("common.preview"))} · ${ssrInterpolate(unref(t)("common.translationPending"))}</p>`);
			else _push(`<!---->`);
			_push(ssrRenderComponent(SearchBreadcrumbs_default, null, null, _parent));
			if (error.value && unref(session).account) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if ((authPage.value || privatePage.value) && !unref(session).account) {
				_push(`<section class="login-panel surface"><h1>${ssrInterpolate(registering.value ? _ctx.$t("ui.register") : _ctx.$t("common.login"))}</h1>`);
				if (unref(route).query.updated === "1") _push(`<p role="status">${ssrInterpolate(_ctx.$t("customer.passwordChanged"))}</p>`);
				else _push(`<!---->`);
				_push(`<form class="space-y-4">`);
				if (registering.value) _push(`<label>${ssrInterpolate(_ctx.$t("ui.name"))}<input${ssrRenderAttr("value", name.value)} required minlength="2" maxlength="80" autocomplete="name"></label>`);
				else _push(`<!---->`);
				_push(`<label>${ssrInterpolate(_ctx.$t("ui.email"))}<input${ssrRenderAttr("value", email.value)} type="email" required maxlength="120" autocomplete="username"></label><label>${ssrInterpolate(_ctx.$t("ui.password"))}<input${ssrRenderAttr("value", password.value)} type="password" required minlength="8" maxlength="128"${ssrRenderAttr("autocomplete", registering.value ? "new-password" : "current-password")}></label>`);
				if (registering.value) _push(`<label>${ssrInterpolate(_ctx.$t("ui.confirmPassword"))}<input${ssrRenderAttr("value", confirmation.value)} type="password" required minlength="8" maxlength="128" autocomplete="new-password"></label>`);
				else _push(`<!---->`);
				if (registering.value) _push(`<label>${ssrInterpolate(_ctx.$t("ui.referral"))}<input${ssrRenderAttr("value", referral.value)} maxlength="40" autocomplete="off"></label>`);
				else _push(`<!---->`);
				if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
				else _push(`<!---->`);
				_push(`<button class="primary" type="submit"${ssrIncludeBooleanAttr(busy.value || !unref(session).checked) ? " disabled" : ""}>${ssrInterpolate(registering.value ? _ctx.$t("ui.register") : _ctx.$t("common.login"))}</button></form><button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(registering.value ? _ctx.$t("ui.backToLogin") : _ctx.$t("ui.register"))}</button>`);
				if (!registering.value) _push(ssrRenderComponent(_component_LocaleLink, { to: "/recovery" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("customer.recovery"))}`);
						else return [createTextVNode(toDisplayString$1(_ctx.$t("customer.recovery")), 1)];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				if (!unref(session).checked && error.value) _push(`<button type="button">${ssrInterpolate(_ctx.$t("ui.retry"))}</button>`);
				else _push(`<!---->`);
				_push(`</section>`);
			} else if (unref(session).checked && !unref(session).account && currentPath.value === "/games") _push(ssrRenderComponent(unref(PublicCatalog), { domain: "games" }, null, _parent));
			else if (!unref(session).checked && !error.value) _push(`<p role="status">${ssrInterpolate(_ctx.$t("ui.checkingSession"))}</p>`);
			else if (customerPage.value) {
				_push(`<div class="customer-layout">`);
				_push(ssrRenderComponent(CustomerNavigation_default, null, null, _parent));
				_push(`<div class="customer-main">`);
				_push(ssrRenderComponent(_component_RouterView, { key: unref(stripLocale)(_ctx.$route.path) }, null, _parent));
				_push(`</div></div>`);
			} else if (unref(route).meta.customer === true) _push(`<p class="surface" role="alert">${ssrInterpolate(_ctx.$t("customer.accountOnly"))}</p>`);
			else _push(ssrRenderComponent(_component_RouterView, { key: unref(stripLocale)(_ctx.$route.path) }, null, _parent));
			_push(`</main><footer class="brand-footer"><div class="footer-brand"><strong>Social<span>One</span></strong><p>${ssrInterpolate(_ctx.$t("app.006"))}</p><small>${ssrInterpolate(_ctx.$t("app.007"))}<br>${ssrInterpolate(_ctx.$t("app.008"))}</small></div><div><h2>${ssrInterpolate(_ctx.$t("app.009"))}</h2>`);
			_push(ssrRenderComponent(_component_LocaleLink, { to: "/games" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`${ssrInterpolate(_ctx.$t("common.games"))}`);
					else return [createTextVNode(toDisplayString$1(_ctx.$t("common.games")), 1)];
				}),
				_: 1
			}, _parent));
			_push(ssrRenderComponent(_component_LocaleLink, { to: "/services" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`${ssrInterpolate(_ctx.$t("common.services"))}`);
					else return [createTextVNode(toDisplayString$1(_ctx.$t("common.services")), 1)];
				}),
				_: 1
			}, _parent));
			_push(ssrRenderComponent(_component_LocaleLink, { to: "/shop" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`${ssrInterpolate(_ctx.$t("common.shop"))}`);
					else return [createTextVNode(toDisplayString$1(_ctx.$t("common.shop")), 1)];
				}),
				_: 1
			}, _parent));
			_push(`</div><div><h2>${ssrInterpolate(_ctx.$t("app.010"))}</h2>`);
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
			_push(ssrRenderComponent(_component_LocaleLink, {
				to: "/about",
				lang: "th"
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`เกี่ยวกับเรา`);
					else return [createTextVNode("เกี่ยวกับเรา")];
				}),
				_: 1
			}, _parent));
			_push(ssrRenderComponent(_component_LocaleLink, { to: "/faq" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`FAQ`);
					else return [createTextVNode("FAQ")];
				}),
				_: 1
			}, _parent));
			_push(ssrRenderComponent(_component_LocaleLink, { to: "/knowledge" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`Knowledge Base`);
					else return [createTextVNode("Knowledge Base")];
				}),
				_: 1
			}, _parent));
			_push(`</div><div class="footer-meta"><span>© SocialOne · Local Preview</span>`);
			_push(ssrRenderComponent(_component_LocaleLink, { to: "/policies" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`${ssrInterpolate(_ctx.$t("app.013"))}`);
					else return [createTextVNode(toDisplayString$1(_ctx.$t("app.013")), 1)];
				}),
				_: 1
			}, _parent));
			_push(ssrRenderComponent(_component_LocaleLink, {
				to: "/policies/cookies",
				lang: "th"
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`ตั้งค่าคุกกี้`);
					else return [createTextVNode("ตั้งค่าคุกกี้")];
				}),
				_: 1
			}, _parent));
			_push(`<span>Electric Blue Edition</span></div></footer>`);
			_push(ssrRenderComponent(unref(Sonner_default), { "rich-colors": "" }, null, _parent));
			_push(`<!--]-->`);
		};
	}
});
// src/App.vue
var _sfc_setup$6 = App_vue_vue_type_script_setup_true_lang_default.setup;
App_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/App.vue");
	return _sfc_setup$6 ? _sfc_setup$6(props, ctx) : void 0;
};
var App_default = App_vue_vue_type_script_setup_true_lang_default;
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
			_push(ssrRenderComponent(unref(RouterLink), mergeProps({ to: destination.value }, _ctx.$attrs, _attrs), {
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
var _sfc_setup$5 = LocaleLink_vue_vue_type_script_setup_true_lang_default.setup;
LocaleLink_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/LocaleLink.vue");
	return _sfc_setup$5 ? _sfc_setup$5(props, ctx) : void 0;
};
var LocaleLink_default = LocaleLink_vue_vue_type_script_setup_true_lang_default;
// src/components/MediaCover.vue?vue&type=script&setup=true&lang.ts
var MediaCover_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "MediaCover",
	__ssrInlineRender: true,
	props: {
		src: {},
		title: {},
		alt: {},
		kind: {}
	},
	setup(__props) {
		const props = __props;
		const failed = ref(false);
		watch(() => props.src, () => {
			failed.value = false;
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<div${ssrRenderAttrs(mergeProps({ class: "media-cover" }, _attrs))}>`);
			if (__props.src && !failed.value) _push(`<img${ssrRenderAttr("src", __props.src)}${ssrRenderAttr("alt", __props.alt || __props.title)} loading="lazy" decoding="async" referrerpolicy="no-referrer">`);
			else _push(`<div class="cover-placeholder" aria-hidden="true"><span>${ssrInterpolate(__props.title.slice(0, 2).toUpperCase())}</span><i></i></div>`);
			if (__props.kind) _push(`<span class="cover-kind">${ssrInterpolate(__props.kind)}</span>`);
			else _push(`<!---->`);
			_push(`</div>`);
		};
	}
});
// src/components/MediaCover.vue
var _sfc_setup$4 = MediaCover_vue_vue_type_script_setup_true_lang_default.setup;
MediaCover_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/MediaCover.vue");
	return _sfc_setup$4 ? _sfc_setup$4(props, ctx) : void 0;
};
var MediaCover_default = MediaCover_vue_vue_type_script_setup_true_lang_default;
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
var _sfc_setup$3 = Button_vue_vue_type_script_setup_true_lang_default.setup;
Button_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/ui/button/Button.vue");
	return _sfc_setup$3 ? _sfc_setup$3(props, ctx) : void 0;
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
var _sfc_setup$2 = EmptyPanel_vue_vue_type_script_setup_true_lang_default.setup;
EmptyPanel_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/EmptyPanel.vue");
	return _sfc_setup$2 ? _sfc_setup$2(props, ctx) : void 0;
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
var _sfc_setup$1 = Skeleton_vue_vue_type_script_setup_true_lang_default.setup;
Skeleton_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/ui/skeleton/Skeleton.vue");
	return _sfc_setup$1 ? _sfc_setup$1(props, ctx) : void 0;
};
var Skeleton_default = Skeleton_vue_vue_type_script_setup_true_lang_default;
// src/pages/Storefront.vue?vue&type=script&setup=true&lang.ts
var Storefront_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "Storefront",
	__ssrInlineRender: true,
	setup(__props) {
		const { t, locale } = useI18n();
		const route = useRoute();
		const snapshot = usePublicData();
		const query = ref(typeof route.query.q === "string" ? route.query.q : "");
		const search = ref(query.value);
		const category = ref("");
		const games = ref(snapshot.value?.catalog.games || []);
		const services = ref(snapshot.value?.catalog.services || []);
		const articles = ref(snapshot.value?.articles || []);
		const catalog = ref(snapshot.value?.shop);
		const error = ref("");
		const loading = ref(!snapshot.value);
		const categories = computed(() => [...new Set(games.value.map((g) => g.category).filter((c) => !!c))]);
		const visibleGames = computed(() => games.value.filter((g) => (!category.value || g.category === category.value) && g.name.toLowerCase().includes(search.value.toLowerCase())).slice(0, 8));
		const news = computed(() => articles.value.filter((a) => ![
			"skin",
			"event",
			"promotion",
			"help"
		].includes(a.category)).slice(0, 3));
		const upcoming = computed(() => articles.value.filter((a) => ["skin", "event"].includes(a.category) && a.starts_at && new Date(a.starts_at).getTime() >= Date.now()).slice(0, 3));
		const promotions = computed(() => articles.value.filter((a) => a.category === "promotion").slice(0, 3));
		const results = computed(() => {
			if (!search.value) return [];
			const normalize = (value) => value.normalize("NFKC").toLocaleLowerCase(locale.value);
			const term = normalize(search.value.trim());
			return [
				...games.value.map((x) => ({
					name: x.name,
					search: x.name + " " + x.category,
					kind: t("common.games"),
					to: {
						path: "/games",
						query: { q: x.name }
					}
				})),
				...services.value.map((x) => ({
					name: x.name,
					search: x.service_id + " " + x.name + " " + x.category + " " + x.platform,
					kind: t("common.services"),
					to: {
						path: "/services",
						query: { q: x.name }
					}
				})),
				...(catalog.value?.products ?? []).map((x) => ({
					name: x.name,
					search: [
						x.name,
						x.sku,
						x.game,
						x.platform
					].join(" "),
					kind: t("common.shop"),
					to: {
						path: "/shop",
						query: { q: x.sku }
					}
				})),
				...articles.value.map((x) => ({
					name: x.title,
					search: x.title + " " + x.game,
					kind: t("common.news"),
					to: {
						path: "/news",
						query: { article: x.slug }
					}
				}))
			].filter((x) => normalize(x.search).includes(term)).slice(0, 20);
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
				articles.value = editorial.articles;
				games.value = live.games;
				services.value = live.services;
			} catch (e) {
				error.value = e.message;
			} finally {
				loading.value = false;
			}
		}
		onMounted(() => {
			if (!snapshot.value) return load();
		});
		watch(snapshot, (data) => {
			if (data) {
				games.value = data.catalog.games;
				services.value = data.catalog.services;
				articles.value = data.articles;
				catalog.value = data.shop;
				loading.value = false;
			}
		});
		watch(() => route.query.q, (value) => {
			query.value = typeof value === "string" ? value : "";
			search.value = query.value.trim();
		});
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[--><section class="electric-hero"><div class="hero-copy"><p class="hero-kicker"><span></span> YOUR NEXT LEVEL STARTS HERE</p>`);
			if (unref(snapshot)?.translation?.title) _push(`<h1>${ssrInterpolate(unref(snapshot).translation.title)}</h1>`);
			else _push(`<h1>${ssrInterpolate(unref(t)("common.headline1"))}<br><em>${ssrInterpolate(unref(t)("common.headline2"))}</em></h1>`);
			_push(`<p>${ssrInterpolate(unref(snapshot)?.translation?.description || unref(t)("common.subtitle"))}</p><div class="hero-actions">`);
			_push(ssrRenderComponent(unref(Button_default), {
				"as-child": "",
				size: "lg"
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(ssrRenderComponent(_component_LocaleLink, { to: "/games" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								_push(`${ssrInterpolate(unref(t)("common.cta"))} `);
								_push(ssrRenderComponent(unref(ArrowRight), { size: 18 }, null, _parent, _scopeId));
							} else return [createTextVNode(toDisplayString$1(unref(t)("common.cta")) + " ", 1), createVNode(unref(ArrowRight), { size: 18 })];
						}),
						_: 1
					}, _parent, _scopeId));
					else return [createVNode(_component_LocaleLink, { to: "/games" }, {
						default: withCtx(() => [createTextVNode(toDisplayString$1(unref(t)("common.cta")) + " ", 1), createVNode(unref(ArrowRight), { size: 18 })]),
						_: 1
					})];
				}),
				_: 1
			}, _parent));
			_push(ssrRenderComponent(_component_LocaleLink, {
				class: "hero-secondary",
				to: "/shop"
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(`${ssrInterpolate(_ctx.$t("storefront.001"))} `);
						_push(ssrRenderComponent(unref(Gift), { size: 17 }, null, _parent, _scopeId));
					} else return [createTextVNode(toDisplayString$1(_ctx.$t("storefront.001")) + " ", 1), createVNode(unref(Gift), { size: 17 })];
				}),
				_: 1
			}, _parent));
			_push(`</div><span class="hero-trust">`);
			_push(ssrRenderComponent(unref(ShieldCheck), { size: 16 }, null, _parent));
			_push(` ${ssrInterpolate(_ctx.$t("storefront.002"))}</span></div><div class="hero-console" aria-hidden="true"><div class="console-orbit"></div><div class="console-mark">S<span>1</span></div><span class="console-caption">PLAY. CONNECT. LEVEL UP.</span>`);
			_push(ssrRenderComponent(unref(Gamepad2), {
				class: "console-pad",
				size: 80,
				"stroke-width": 1
			}, null, _parent));
			_push(`</div></section><form class="discovery-search"><label for="store-search">`);
			_push(ssrRenderComponent(unref(Search), {
				size: 22,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`<span class="sr-only">${ssrInterpolate(_ctx.$t("storefront.003"))}</span></label><input id="store-search"${ssrRenderAttr("value", query.value)} type="search"${ssrRenderAttr("placeholder", _ctx.$t("storefront.004"))}>`);
			_push(ssrRenderComponent(unref(Button_default), { type: "submit" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`${ssrInterpolate(_ctx.$t("common.search"))}`);
					else return [createTextVNode(toDisplayString$1(_ctx.$t("common.search")), 1)];
				}),
				_: 1
			}, _parent));
			_push(`</form>`);
			if (search.value) {
				_push(`<section class="surface" aria-live="polite"><div class="section-heading"><h2>${ssrInterpolate(_ctx.$t("ui.searchResults"))} · ${ssrInterpolate(search.value)}</h2><button>${ssrInterpolate(_ctx.$t("ui.clearSearch"))}</button></div>`);
				if (!results.value.length) _push(`<p>${ssrInterpolate(_ctx.$t("ui.noResults"))}</p>`);
				else _push(`<!---->`);
				_push(`<ul class="search-results"><!--[-->`);
				ssrRenderList(results.value, (item, index) => {
					_push(`<li>`);
					_push(ssrRenderComponent(_component_LocaleLink, { to: item.to }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								_push(`${ssrInterpolate(item.name)} <span${_scopeId}>${ssrInterpolate(item.kind)} `);
								_push(ssrRenderComponent(unref(ArrowRight), { size: 14 }, null, _parent, _scopeId));
								_push(`</span>`);
							} else return [createTextVNode(toDisplayString$1(item.name) + " ", 1), createVNode("span", null, [createTextVNode(toDisplayString$1(item.kind) + " ", 1), createVNode(unref(ArrowRight), { size: 14 })])];
						}),
						_: 2
					}, _parent));
					_push(`</li>`);
				});
				_push(`<!--]--></ul></section>`);
			} else _push(`<!---->`);
			_push(`<nav class="service-rail"${ssrRenderAttr("aria-label", _ctx.$t("storefront.005"))}>`);
			_push(ssrRenderComponent(_component_LocaleLink, { to: "/games" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(ssrRenderComponent(unref(Gamepad2), null, null, _parent, _scopeId));
						_push(`<span${_scopeId}><strong${_scopeId}>${ssrInterpolate(_ctx.$t("common.games"))}</strong><small${_scopeId}>${ssrInterpolate(_ctx.$t("storefront.006"))}</small></span>`);
						_push(ssrRenderComponent(unref(ArrowRight), { size: 16 }, null, _parent, _scopeId));
					} else return [
						createVNode(unref(Gamepad2)),
						createVNode("span", null, [createVNode("strong", null, toDisplayString$1(_ctx.$t("common.games")), 1), createVNode("small", null, toDisplayString$1(_ctx.$t("storefront.006")), 1)]),
						createVNode(unref(ArrowRight), { size: 16 })
					];
				}),
				_: 1
			}, _parent));
			_push(ssrRenderComponent(_component_LocaleLink, { to: "/services" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(ssrRenderComponent(unref(Radio), null, null, _parent, _scopeId));
						_push(`<span${_scopeId}><strong${_scopeId}>${ssrInterpolate(_ctx.$t("common.services"))}</strong><small${_scopeId}>${ssrInterpolate(_ctx.$t("storefront.007"))}</small></span>`);
						_push(ssrRenderComponent(unref(ArrowRight), { size: 16 }, null, _parent, _scopeId));
					} else return [
						createVNode(unref(Radio)),
						createVNode("span", null, [createVNode("strong", null, toDisplayString$1(_ctx.$t("common.services")), 1), createVNode("small", null, toDisplayString$1(_ctx.$t("storefront.007")), 1)]),
						createVNode(unref(ArrowRight), { size: 16 })
					];
				}),
				_: 1
			}, _parent));
			_push(ssrRenderComponent(_component_LocaleLink, { to: "/shop" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(ssrRenderComponent(unref(Gift), null, null, _parent, _scopeId));
						_push(`<span${_scopeId}><strong${_scopeId}>${ssrInterpolate(_ctx.$t("common.shop"))}</strong><small${_scopeId}>${ssrInterpolate(_ctx.$t("storefront.008"))}</small></span>`);
						_push(ssrRenderComponent(unref(ArrowRight), { size: 16 }, null, _parent, _scopeId));
					} else return [
						createVNode(unref(Gift)),
						createVNode("span", null, [createVNode("strong", null, toDisplayString$1(_ctx.$t("common.shop")), 1), createVNode("small", null, toDisplayString$1(_ctx.$t("storefront.008")), 1)]),
						createVNode(unref(ArrowRight), { size: 16 })
					];
				}),
				_: 1
			}, _parent));
			_push(`</nav>`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)} <button>${ssrInterpolate(_ctx.$t("ui.retry"))}</button></p>`);
			else _push(`<!---->`);
			_push(`<section class="discovery-section"><div class="section-heading"><div><p class="eyebrow">FIND YOUR NEXT GAME</p><h2>${ssrInterpolate(_ctx.$t("storefront.009"))}</h2></div>`);
			_push(ssrRenderComponent(_component_LocaleLink, {
				class: "section-link",
				to: "/games"
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(`${ssrInterpolate(_ctx.$t("publicCatalog.013"))} `);
						_push(ssrRenderComponent(unref(ArrowRight), { size: 17 }, null, _parent, _scopeId));
					} else return [createTextVNode(toDisplayString$1(_ctx.$t("publicCatalog.013")) + " ", 1), createVNode(unref(ArrowRight), { size: 17 })];
				}),
				_: 1
			}, _parent));
			_push(`</div><div class="category-tabs"><button${ssrRenderAttr("aria-pressed", !category.value)}>${ssrInterpolate(_ctx.$t("common.all"))} `);
			if (games.value.length) _push(`<span>${ssrInterpolate(games.value.length)}</span>`);
			else _push(`<!---->`);
			_push(`</button><!--[-->`);
			ssrRenderList(categories.value, (c) => {
				_push(`<button${ssrRenderAttr("aria-pressed", category.value === c)}>${ssrInterpolate(c)}</button>`);
			});
			_push(`<!--]--></div>`);
			if (loading.value) {
				_push(`<div class="game-card-grid" role="status"${ssrRenderAttr("aria-label", _ctx.$t("ui.loadingGames"))}><!--[-->`);
				ssrRenderList(8, (n) => {
					_push(ssrRenderComponent(unref(Skeleton_default), {
						key: n,
						class: "h-64 rounded-2xl"
					}, null, _parent));
				});
				_push(`<!--]--></div>`);
			} else {
				_push(`<div class="game-card-grid"><!--[-->`);
				ssrRenderList(visibleGames.value, (g) => {
					_push(ssrRenderComponent(_component_LocaleLink, {
						key: g.id,
						to: "/games/" + (g.localized_slug || g.id),
						class: "visual-card"
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								_push(ssrRenderComponent(MediaCover_default, {
									src: g.image,
									alt: g.image_alt,
									title: g.name,
									kind: "24TERM"
								}, null, _parent, _scopeId));
								_push(`<div class="visual-card-body"${_scopeId}><h3${_scopeId}>${ssrInterpolate(g.name)}</h3><p${_scopeId}>${ssrInterpolate(g.price ? _ctx.$t("common.fromPrice") + " " + unref(money)(g.price) : _ctx.$t("common.details"))}</p><span class="card-arrow"${_scopeId}>`);
								_push(ssrRenderComponent(unref(ArrowRight), { size: 17 }, null, _parent, _scopeId));
								_push(`</span></div>`);
							} else return [createVNode(MediaCover_default, {
								src: g.image,
								alt: g.image_alt,
								title: g.name,
								kind: "24TERM"
							}, null, 8, [
								"src",
								"alt",
								"title"
							]), createVNode("div", { class: "visual-card-body" }, [
								createVNode("h3", null, toDisplayString$1(g.name), 1),
								createVNode("p", null, toDisplayString$1(g.price ? _ctx.$t("common.fromPrice") + " " + unref(money)(g.price) : _ctx.$t("common.details")), 1),
								createVNode("span", { class: "card-arrow" }, [createVNode(unref(ArrowRight), { size: 17 })])
							])];
						}),
						_: 2
					}, _parent));
				});
				_push(`<!--]--></div>`);
			}
			_push(`</section><section class="shop-feature discovery-section"><div class="section-heading"><div><p class="eyebrow">SOCIALONE DIGITAL STORE</p><h2>${ssrInterpolate(_ctx.$t("storefront.010"))}</h2></div>`);
			_push(ssrRenderComponent(_component_LocaleLink, {
				class: "section-link",
				to: "/shop"
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(`${ssrInterpolate(_ctx.$t("storefront.011"))} `);
						_push(ssrRenderComponent(unref(ArrowRight), { size: 17 }, null, _parent, _scopeId));
					} else return [createTextVNode(toDisplayString$1(_ctx.$t("storefront.011")) + " ", 1), createVNode(unref(ArrowRight), { size: 17 })];
				}),
				_: 1
			}, _parent));
			_push(`</div>`);
			if (catalog.value?.products.length) {
				_push(`<div class="game-card-grid"><!--[-->`);
				ssrRenderList(catalog.value.products.slice(0, 4), (p) => {
					_push(ssrRenderComponent(_component_LocaleLink, {
						key: p.id,
						class: "visual-card",
						to: "/shop/" + (p.localized_slug || p.sku)
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								_push(ssrRenderComponent(MediaCover_default, {
									src: p.image,
									alt: p.image_alt,
									title: p.name,
									kind: p.platform
								}, null, _parent, _scopeId));
								_push(`<div class="visual-card-body"${_scopeId}><h3${_scopeId}>${ssrInterpolate(p.name)}</h3><p${_scopeId}>${ssrInterpolate(unref(money)(p.price))}</p></div>`);
							} else return [createVNode(MediaCover_default, {
								src: p.image,
								alt: p.image_alt,
								title: p.name,
								kind: p.platform
							}, null, 8, [
								"src",
								"alt",
								"title",
								"kind"
							]), createVNode("div", { class: "visual-card-body" }, [createVNode("h3", null, toDisplayString$1(p.name), 1), createVNode("p", null, toDisplayString$1(unref(money)(p.price)), 1)])];
						}),
						_: 2
					}, _parent));
				});
				_push(`<!--]--></div>`);
			} else if (!loading.value) _push(ssrRenderComponent(EmptyPanel_default, {
				title: _ctx.$t("storefront.012"),
				description: _ctx.$t("storefront.013"),
				to: "/games",
				action: _ctx.$t("storefront.014")
			}, null, _parent));
			else _push(`<!---->`);
			_push(`</section><section class="social-feature"><div><p class="eyebrow">CONNECT YOUR DIGITAL WORLD</p><h2>Social Media Services</h2><p>${ssrInterpolate(_ctx.$t("storefront.015"))}<br>${ssrInterpolate(_ctx.$t("storefront.016"))}</p>`);
			_push(ssrRenderComponent(unref(Button_default), { "as-child": "" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(ssrRenderComponent(_component_LocaleLink, { to: "/services" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								_push(`${ssrInterpolate(_ctx.$t("storefront.017"))} `);
								_push(ssrRenderComponent(unref(ArrowRight), { size: 17 }, null, _parent, _scopeId));
							} else return [createTextVNode(toDisplayString$1(_ctx.$t("storefront.017")) + " ", 1), createVNode(unref(ArrowRight), { size: 17 })];
						}),
						_: 1
					}, _parent, _scopeId));
					else return [createVNode(_component_LocaleLink, { to: "/services" }, {
						default: withCtx(() => [createTextVNode(toDisplayString$1(_ctx.$t("storefront.017")) + " ", 1), createVNode(unref(ArrowRight), { size: 17 })]),
						_: 1
					})];
				}),
				_: 1
			}, _parent));
			_push(`</div><div class="social-feature-aside">`);
			_push(ssrRenderComponent(unref(Radio), { size: 48 }, null, _parent));
			_push(`<strong>${ssrInterpolate(services.value.length)} ${ssrInterpolate(_ctx.$t("publicCatalog.006"))}</strong><span>${ssrInterpolate(_ctx.$t("storefront.018"))}</span></div></section><section class="discovery-section"><div class="section-heading"><div><p class="eyebrow">OFFERS FOR YOUR NEXT LEVEL</p><h2>${ssrInterpolate(_ctx.$t("common.promotions"))}</h2></div>`);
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
				_: 1
			}, _parent));
			_push(`</div>`);
			if (promotions.value.length) {
				_push(`<div class="tile-grid"><!--[-->`);
				ssrRenderList(promotions.value, (p) => {
					_push(`<article class="surface"><h3>${ssrInterpolate(p.title)}</h3><p>${ssrInterpolate(p.summary)}</p>`);
					_push(ssrRenderComponent(_component_LocaleLink, { to: {
						path: "/promotions",
						query: { article: p.slug }
					} }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("storefront.019"))}`);
							else return [createTextVNode(toDisplayString$1(_ctx.$t("storefront.019")), 1)];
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
			_push(`</section><section class="discovery-section"><div class="section-heading"><div><p class="eyebrow">STAY IN THE GAME</p><h2>${ssrInterpolate(_ctx.$t("storefront.023"))}</h2></div>`);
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
				_: 1
			}, _parent));
			_push(`</div>`);
			if (news.value.length) {
				_push(`<div class="tile-grid"><!--[-->`);
				ssrRenderList(news.value, (a) => {
					_push(ssrRenderComponent(_component_LocaleLink, {
						key: a.slug,
						class: "visual-card",
						to: "/news/" + (a.localized_slug || a.slug)
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								_push(ssrRenderComponent(MediaCover_default, {
									src: a.image,
									alt: a.image_alt,
									title: a.game || a.title,
									kind: "NEWS"
								}, null, _parent, _scopeId));
								_push(`<div class="visual-card-body"${_scopeId}><h3${_scopeId}>${ssrInterpolate(a.title)}</h3><p${_scopeId}>${ssrInterpolate(a.summary)}</p></div>`);
							} else return [createVNode(MediaCover_default, {
								src: a.image,
								alt: a.image_alt,
								title: a.game || a.title,
								kind: "NEWS"
							}, null, 8, [
								"src",
								"alt",
								"title"
							]), createVNode("div", { class: "visual-card-body" }, [createVNode("h3", null, toDisplayString$1(a.title), 1), createVNode("p", null, toDisplayString$1(a.summary), 1)])];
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
			_push(`</section><section class="calendar-strip">`);
			_push(ssrRenderComponent(unref(CalendarDays), { size: 34 }, null, _parent));
			_push(`<div><p class="eyebrow">GAME EVENTS &amp; SKINS</p><h2>${ssrInterpolate(upcoming.value.length ? upcoming.value[0]?.title : _ctx.$t("storefront.028"))}</h2><p>${ssrInterpolate(upcoming.value.length ? upcoming.value[0]?.summary : _ctx.$t("storefront.029"))}</p></div>`);
			_push(ssrRenderComponent(unref(Button_default), {
				"as-child": "",
				variant: "outline"
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(ssrRenderComponent(_component_LocaleLink, { to: "/events" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								_push(`${ssrInterpolate(_ctx.$t("storefront.030"))} `);
								_push(ssrRenderComponent(unref(ArrowRight), { size: 16 }, null, _parent, _scopeId));
							} else return [createTextVNode(toDisplayString$1(_ctx.$t("storefront.030")) + " ", 1), createVNode(unref(ArrowRight), { size: 16 })];
						}),
						_: 1
					}, _parent, _scopeId));
					else return [createVNode(_component_LocaleLink, { to: "/events" }, {
						default: withCtx(() => [createTextVNode(toDisplayString$1(_ctx.$t("storefront.030")) + " ", 1), createVNode(unref(ArrowRight), { size: 16 })]),
						_: 1
					})];
				}),
				_: 1
			}, _parent));
			_push(`</section><section class="help-strip">`);
			_push(ssrRenderComponent(unref(ShieldCheck), { size: 28 }, null, _parent));
			_push(`<div><h2>${ssrInterpolate(_ctx.$t("storefront.031"))}</h2><p>${ssrInterpolate(_ctx.$t("storefront.032"))}</p></div>`);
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
			_push(`</section><!--]-->`);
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
var Storefront_default = Storefront_vue_vue_type_script_setup_true_lang_default;
var business_pages_default = {
	about: {
		"title": "เกี่ยวกับ SocialOne",
		"description": "SocialOne Local คือระบบทดลองสำหรับเลือกแพ็กเกจเติมเกม บริการ Social และร้านรหัสเกม พร้อมประวัติรายการและระบบช่วยเหลือในบัญชี",
		"pending": "รอยืนยันชื่อผู้ประกอบการตามกฎหมาย รูปแบบธุรกิจ ประเทศที่ให้บริการ ที่อยู่ และข้อมูลทะเบียนที่ต้องแสดง"
	},
	contact: {
		"title": "ติดต่อเรา",
		"description": "ส่งคำร้องผ่านบัญชี SocialOne เพื่อให้ทีมงานตอบและให้คุณติดตามบทสนทนาได้ในที่เดียว หากเกี่ยวกับการซื้อ ให้ระบุประเภทและเลขคำสั่งซื้อจากบัญชีที่ใช้ซื้อ",
		"pending": "รอยืนยันช่องทางสำหรับผู้เข้าใช้งานที่เข้าสู่ระบบไม่ได้ ช่องทางร้องเรียนและใช้สิทธิข้อมูลส่วนบุคคล รวมถึงเวลาทำการ"
	},
	"policies/terms": {
		"title": "ข้อกำหนดการให้บริการ",
		"description": "สภาพแวดล้อมนี้ใช้บัญชีและเครดิตทดลองสำหรับตรวจเส้นทางการสั่งซื้อ ลูกค้าดูราคาและรายละเอียดแพ็กเกจก่อนยืนยัน และติดตามรายการจากบัญชีของตนเอง",
		"pending": "รอยืนยันคู่สัญญา ขอบเขตที่เปิดขายจริง ขั้นตอนรับคำสั่งซื้อ ข้อกำหนดรายสินค้า การระงับบัญชี และการระงับข้อพิพาท"
	},
	"policies/privacy": {
		"title": "นโยบายความเป็นส่วนตัว",
		"description": "ระบบทดลองใช้ข้อมูลบัญชี เซสชัน และประวัติรายการเพื่อให้เจ้าของบัญชีใช้งานและติดตามรายการได้ คำร้องอาจมีเลขคำสั่งซื้อ ข้อความ และรูปที่คุณเลือกแนบ เจ้าของคำร้องและเจ้าหน้าที่ที่มีสิทธิ์ช่วยเหลือเข้าดูคำร้องได้",
		"pending": "รอยืนยันผู้ควบคุมข้อมูล ช่องทางใช้สิทธิ วัตถุประสงค์และฐานกฎหมายรายกิจกรรม ข้อมูลจำเป็น ผู้รับข้อมูล การโอนข้อมูล ระยะเก็บรักษา และขั้นตอนลบข้อมูล"
	},
	"policies/cookies": {
		"title": "การตั้งค่าคุกกี้และข้อมูลในเบราว์เซอร์",
		"description": "คุกกี้เซสชันช่วยให้บัญชีอยู่ในสถานะเข้าสู่ระบบ คุณเลือกให้เบราว์เซอร์จดจำภาษาและธีมได้ คุกกี้ภาษามีอายุสูงสุดหนึ่งปี และการเลือกปิดจะลบภาษาและธีมที่บันทึกในเบราว์เซอร์นี้",
		"pending": "รอตรวจบัญชีคุกกี้และผู้ให้บริการของระบบที่จะเผยแพร่จริง"
	},
	"policies/refunds": {
		"title": "นโยบายคืนเงิน",
		"description": "ในร้านรหัสเกม Local คุณส่งคำขอคืนเครดิตทดลองจากหน้าสินค้าของฉันได้เมื่อรายการรองรับ และติดตามผลจากบัญชี สำหรับปัญหาของรายการอื่น ให้ส่งคำร้องพร้อมเลขอ้างอิง",
		"pending": "รอยืนยันสิทธิคืนเงินและข้อยกเว้นตามประเภทสินค้า วิธีใช้สิทธิ วันเริ่มนับ กำหนดคืนเงิน ช่องทางคืนเงิน และการจัดการกรณีเปิดดูหรือใช้รหัสแล้ว"
	},
	"policies/warranty": {
		"title": "นโยบายการรับประกัน",
		"description": "ตรวจเงื่อนไขที่แสดงในหน้าสินค้าก่อนซื้อ หากรหัสใช้ไม่ได้ ให้แจ้งเลขคำสั่งซื้อและข้อความผิดพลาดผ่านคำร้อง เก็บรหัสเต็มไว้เป็นส่วนตัว",
		"pending": "รอยืนยันเงื่อนไขรายสินค้า หลักฐานที่ใช้ ระยะรับประกัน และวิธีเปลี่ยนหรือเยียวยารายการที่มีปัญหา"
	},
	"policies/payments": {
		"title": "เงื่อนไขการชำระเงิน",
		"description": "SocialOne Local ใช้ Test Wallet เพื่อทดสอบการชำระเงิน บัญชีแสดงยอดและรายการเครดิตทดลอง และแสดงรายละเอียดรายการก่อนยืนยัน",
		"pending": "รอยืนยันผู้รับชำระ ช่องทางและสกุลเงินจริง ค่าธรรมเนียม ภาษี เอกสารรับเงิน การตรวจรายการซ้ำ และสถานะทางกฎหมายของกระเป๋าเงิน"
	},
	"policies/game-code-delivery": {
		"title": "นโยบายการจัดส่งรหัสเกม",
		"description": "เมื่อซื้อรหัสทดลองสำเร็จ ให้เปิดหน้าสินค้าของฉันจากบัญชีที่ใช้ซื้อ ก่อนแลกให้ตรวจแพลตฟอร์มและภูมิภาคตามหน้าสินค้า หากรหัสยังไม่แสดงหรือใช้งานไม่ได้ ให้ส่งคำร้องพร้อมเลขคำสั่งซื้อ",
		"pending": "รอยืนยันแหล่งและสิทธิจำหน่ายรหัส ช่องทางและกรอบเวลาส่งมอบ ข้อจำกัดของผู้ให้บริการ และวิธีแก้กรณีส่งช้า รหัสผิด หรือรหัสใช้แล้ว"
	}
};
// src/app-factory.ts
async function createApplication(url, snapshot, server = false) {
	const i18n = await makeI18n(localeCode(url.split("/").filter(Boolean)[0]));
	const pinia = createPinia();
	const publicData = shallowRef(snapshot);
	let initialNavigation = true;
	const app = snapshot || server ? createSSRApp(App_default) : createApp(App_default);
	const shell = defineComponent({ setup: () => () => h(RouterView) });
	const account = { account: true };
	const customer = {
		account: true,
		customer: true
	};
	const accountPage = () => import("./assets/CustomerAccount-gbXBnvWI.js");
	const historyPage = () => import("./assets/CustomerHistory-Ps3E2-kZ.js");
	const router = createRouter({
		history: server ? createMemoryHistory("/v4/") : createWebHistory("/v4/"),
		routes: [{
			path: "/:locale(" + locales.map((x) => x.code).join("|") + ")?",
			component: shell,
			children: [
				{
					path: "",
					component: Storefront_default
				},
				{
					path: "shop/:sku",
					component: () => import("./assets/DocumentDetail-CyZy6KF8.js"),
					props: { domain: "shop" }
				},
				{
					path: "news/:slug",
					component: () => import("./assets/DocumentDetail-CyZy6KF8.js"),
					props: { domain: "news" }
				},
				{
					path: "games/:id",
					component: () => import("./assets/GameDetail-V9oz_vwS.js")
				},
				{
					path: "events",
					component: () => import("./assets/EventCalendar-B8FY0pXJ.js")
				},
				{
					path: "account",
					component: accountPage,
					props: { page: "profile" },
					meta: customer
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
					component: () => import("./assets/CustomerRecovery-rZsFDro_.js")
				},
				{
					path: "dashboard",
					component: () => import("./assets/CustomerDashboard-Dz_qpTpC.js"),
					meta: customer
				},
				{
					path: "profile",
					component: accountPage,
					props: { page: "profile" },
					meta: customer
				},
				{
					path: "settings",
					component: accountPage,
					props: { page: "settings" },
					meta: customer
				},
				{
					path: "security",
					component: accountPage,
					props: { page: "security" },
					meta: customer
				},
				{
					path: "sessions",
					component: accountPage,
					props: { page: "sessions" },
					meta: customer
				},
				{
					path: "change-password",
					component: accountPage,
					props: { page: "changePassword" },
					meta: customer
				},
				{
					path: "membership",
					component: accountPage,
					props: { page: "membership" },
					meta: customer
				},
				{
					path: "deposit",
					component: () => import("./assets/CustomerDeposit-B3GQY2OD.js"),
					meta: customer
				},
				{
					path: "cart",
					component: () => import("./assets/ShopCart-L8m_hrOp.js").then((n) => n.n),
					props: { standalone: true },
					meta: customer
				},
				{
					path: "wishlist",
					component: () => import("./assets/CustomerSaved-B4JOXU1V.js"),
					props: { page: "wishlist" },
					meta: customer
				},
				{
					path: "followed-games",
					component: () => import("./assets/CustomerSaved-B4JOXU1V.js"),
					props: { page: "followedGames" },
					meta: customer
				},
				{
					path: "shop",
					component: () => import("./assets/Shop-BU13iSzR.js")
				},
				{
					path: "news",
					component: () => import("./assets/Content-DSbjuwU3.js"),
					props: { section: "news" }
				},
				{
					path: "skins",
					component: () => import("./assets/Content-DSbjuwU3.js"),
					props: { section: "skins" }
				},
				{
					path: "promotions",
					component: () => import("./assets/Content-DSbjuwU3.js"),
					props: { section: "promotions" }
				},
				{
					path: "help",
					component: () => import("./assets/Help-CSLsZL1Q.js")
				},
				{
					path: "support",
					component: () => import("./assets/SupportDesk-PPP0Z3gU.js").then((n) => n.n),
					props: { standalone: true },
					meta: customer
				},
				...["policies", ...Object.keys(business_pages_default)].map((path) => ({
					path,
					component: () => import("./assets/BusinessPages-DWngFT84.js")
				})),
				{
					path: "faq",
					component: () => import("./assets/Help-CSLsZL1Q.js")
				},
				{
					path: "knowledge",
					component: () => import("./assets/Help-CSLsZL1Q.js")
				},
				{
					path: "guides",
					component: () => import("./assets/Help-CSLsZL1Q.js")
				},
				{
					path: "guides/:slug",
					component: () => import("./assets/Help-CSLsZL1Q.js")
				},
				{
					path: "game-guides",
					component: () => import("./assets/Help-CSLsZL1Q.js")
				},
				{
					path: "payment-guides",
					component: () => import("./assets/Help-CSLsZL1Q.js")
				},
				{
					path: "purchases",
					component: () => import("./assets/MyMarket-BsAR411T.js"),
					props: { page: "purchases" },
					meta: customer
				},
				{
					path: "notifications",
					component: () => import("./assets/MyMarket-BsAR411T.js"),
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
					component: () => import("./assets/CustomerOrder-DUoTkwzQ.js"),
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
					component: () => import("./assets/AdminMarket-Jf67Y4dP.js"),
					meta: account
				},
				{
					path: "services",
					component: () => import("./assets/SocialCatalog-BW40lHkB.js")
				},
				{
					path: "service-simulation",
					component: () => import("./assets/Portal-BToqx0Aq.js"),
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
					component: () => import("./assets/AdminCenter-BmhKGg15.js"),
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
					component: () => import("./assets/Games-BBLhcYtV.js")
				},
				{
					path: "game-history",
					component: historyPage,
					props: {
						category: "orders",
						only: "game"
					},
					meta: customer
				}
			]
		}, {
			path: "/:pathMatch(.*)*",
			component: () => import("./assets/NotFound-Dknl1HqP.js")
		}]
	});
	router.beforeEach(async (to, from) => {
		if (!to.params.locale && to.matched.length > 1) {
			const preferred = from.params.locale || !server && storedLocale() || "th";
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
				const data = await api("market/render-snapshot?locale=" + code + "&path=" + encodeURIComponent(path));
				if (data.redirect && data.redirect.target_path !== "/v4" + to.path) {
					initialNavigation = false;
					return {
						path: data.redirect.target_path.slice(3),
						replace: true
					};
				}
				if (data.canonical_path !== void 0 && data.canonical_path !== path) {
					initialNavigation = false;
					return {
						path: "/" + code + "/" + data.canonical_path.split("/").map(encodeURIComponent).join("/"),
						query: to.query,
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
			const selected = locales.find((x) => x.code === code);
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
async function render(url, snapshot) {
	const { app } = await createApplication(url, snapshot, true);
	return renderToString(app);
}
export { remembersDisplay as _, renderSlotFragments as a, businessMeta, cn$1 as c, useSession as d, api as f, stripLocale as g, locales as h, Primitive as i, render$5 as l, money as m, EmptyPanel_default as n, MediaCover_default as o, displayLocale as p, Button_default as r, render, LocaleLink_default as s, business_pages_default as t, usePublicData as u, useI18n as v };
