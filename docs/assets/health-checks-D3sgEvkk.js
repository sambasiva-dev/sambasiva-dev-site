import { l as createVNode, F as Fragment, _ as __astro_tag_component__ } from './astro/server-BgoR1PYK.js';
import { $ as $$PatternArticle } from './PatternArticle-B6hKCiiE.js';
import 'clsx';

const frontmatter = {
  "title": "Health Checks",
  "description": "Expose separate liveness and readiness signals so the platform restarts stuck instances and routes traffic only to ready ones.",
  "pubDate": "2026-11-01T00:00:00.000Z",
  "tags": ["System Design", "Distributed Systems", "Observability", "Health Checks"],
  "category": ["Architecture", "Microservices", "System Design", "Design Patterns", "Observability"],
  "draft": false,
  "featured": false
};
function getHeadings() {
  return [];
}
function _createMdxContent(props) {
  return createVNode($$PatternArticle, {
    slug: "health-checks"
  });
}
function MDXContent(props = {}) {
  const {wrapper: MDXLayout} = props.components || ({});
  return MDXLayout ? createVNode(MDXLayout, {
    ...props,
    children: createVNode(_createMdxContent, {
      ...props
    })
  }) : _createMdxContent();
}
const url = "src/content/blog/health-checks.mdx";
const file = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/health-checks.mdx";
const Content = (props = {}) => MDXContent({
  ...props,
  components: { Fragment: Fragment, ...props.components, },
});
Content[Symbol.for('mdx-component')] = true;
Content[Symbol.for('astro.needsHeadRendering')] = !Boolean(frontmatter.layout);
Content.moduleId = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/health-checks.mdx";
__astro_tag_component__(Content, 'astro:jsx');

export { Content, Content as default, file, frontmatter, getHeadings, url };
