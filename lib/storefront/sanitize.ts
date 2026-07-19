import "server-only";
import sanitizeHtml from "sanitize-html";

/**
 * Sanitizer for creator "Custom HTML" storefront blocks. Renders on OUR
 * domain, so this is strict: structural + inline-style markup only. No
 * scripts, no event handlers, no iframes/objects, no external form posts.
 * Links are forced to https/mailto and open in a new tab with noopener.
 */
export function sanitizeStorefrontHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      "a", "abbr", "b", "blockquote", "br", "caption", "code", "div", "em",
      "figcaption", "figure", "h1", "h2", "h3", "h4", "h5", "h6", "hr", "i",
      "img", "li", "mark", "ol", "p", "pre", "s", "small", "span", "strong",
      "sub", "sup", "table", "tbody", "td", "th", "thead", "tr", "u", "ul",
    ],
    allowedAttributes: {
      "*": ["style", "class"],
      a: ["href", "title", "style", "class"],
      img: ["src", "alt", "width", "height", "style", "class"],
      td: ["colspan", "rowspan", "style", "class"],
      th: ["colspan", "rowspan", "style", "class"],
    },
    allowedSchemes: ["https", "mailto"],
    allowedSchemesAppliedToAttributes: ["href", "src"],
    // Inline styles: layout/typography/color only — no url(), no position:fixed.
    allowedStyles: {
      "*": {
        color: [/^[#a-z0-9(),.\s%-]+$/i],
        "background-color": [/^[#a-z0-9(),.\s%-]+$/i],
        background: [/^[#a-z0-9(),.\s%-]+$/i],
        "font-size": [/^[\d.]+(px|rem|em|%)$/],
        "font-weight": [/^(bold|normal|[1-9]00)$/],
        "font-style": [/^(italic|normal)$/],
        "text-align": [/^(left|right|center|justify)$/],
        "text-decoration": [/^[a-z\s-]+$/],
        "line-height": [/^[\d.]+(px|rem|em|%)?$/],
        "letter-spacing": [/^-?[\d.]+(px|em)$/],
        margin: [/^[\d.\s]+(px|rem|em|%|auto)[\d.\spxremauto%-]*$/],
        padding: [/^[\d.\s]+(px|rem|em|%)[\d.\spxrem%-]*$/],
        border: [/^[\d.]+(px)\s+(solid|dashed|dotted)\s+[#a-z0-9(),.\s%-]+$/i],
        "border-radius": [/^[\d.\s]+(px|rem|em|%)[\d.\spxrem%-]*$/],
        "max-width": [/^[\d.]+(px|rem|em|%)$/],
        width: [/^[\d.]+(px|rem|em|%)$/],
        display: [/^(block|inline|inline-block|flex|grid|none)$/],
        gap: [/^[\d.]+(px|rem|em)$/],
        "flex-wrap": [/^(wrap|nowrap)$/],
        "justify-content": [/^[a-z-]+$/],
        "align-items": [/^[a-z-]+$/],
        "grid-template-columns": [/^[\d.\sa-z()%,-]+$/i],
        "object-fit": [/^(cover|contain)$/],
        opacity: [/^0?\.\d+$|^[01]$/],
      },
    },
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: { ...attribs, target: "_blank", rel: "noopener nofollow ugc" },
      }),
    },
    disallowedTagsMode: "discard",
  });
}
