import { l as createVNode, F as Fragment, _ as __astro_tag_component__ } from './astro/server-BgoR1PYK.js';
import { $ as $$PatternArticle } from './PatternArticle-gxfXfNUz.js';
import 'clsx';

const frontmatter = {
  "title": "Split Brain",
  "description": "A network partition leaves two nodes each believing they are the leader, so both accept conflicting writes.",
  "pubDate": "2026-11-01T00:00:00.000Z",
  "tags": ["System Design", "Distributed Systems", "Split Brain"],
  "category": ["Design Patterns", "Data Consistency"],
  "draft": false,
  "featured": false
};
function getHeadings() {
  return [];
}
function _createMdxContent(props) {
  return createVNode($$PatternArticle, {
    slug: "split-brain"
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
const url = "src/content/blog/split-brain.mdx";
const file = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/split-brain.mdx";
const Content = (props = {}) => MDXContent({
  ...props,
  components: { Fragment: Fragment, ...props.components, },
});
Content[Symbol.for('mdx-component')] = true;
Content[Symbol.for('astro.needsHeadRendering')] = !Boolean(frontmatter.layout);
Content.moduleId = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/split-brain.mdx";
__astro_tag_component__(Content, 'astro:jsx');

export { Content, Content as default, file, frontmatter, getHeadings, url };
