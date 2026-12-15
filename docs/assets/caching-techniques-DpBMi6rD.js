import { l as createVNode, F as Fragment, _ as __astro_tag_component__ } from './astro/server-BgoR1PYK.js';
import { $ as $$PatternArticle } from './PatternArticle-gxfXfNUz.js';
import 'clsx';

const frontmatter = {
  "title": "Caching Techniques Compared: Read, Write, Eviction and Placement",
  "description": "Every common caching technique in one place, how they differ, and when to use each. Links to a detailed post for each policy.",
  "pubDate": "2026-11-01T00:00:00.000Z",
  "tags": ["System Design", "Distributed Systems", "Caching"],
  "category": ["Architecture", "Microservices", "Design Patterns", "System Design", "Scale & Traffic"],
  "draft": false,
  "featured": false
};
function getHeadings() {
  return [{
    "depth": 2,
    "slug": "read-and-write-policies",
    "text": "Read and write policies"
  }, {
    "depth": 2,
    "slug": "where-the-cache-lives",
    "text": "Where the cache lives"
  }, {
    "depth": 2,
    "slug": "eviction-and-expiry",
    "text": "Eviction and expiry"
  }, {
    "depth": 2,
    "slug": "which-one-to-choose",
    "text": "Which one to choose"
  }, {
    "depth": 2,
    "slug": "the-full-pattern",
    "text": "The full pattern"
  }];
}
function _createMdxContent(props) {
  const _components = {
    a: "a",
    h2: "h2",
    li: "li",
    p: "p",
    strong: "strong",
    table: "table",
    tbody: "tbody",
    td: "td",
    th: "th",
    thead: "thead",
    tr: "tr",
    ul: "ul",
    ...props.components
  };
  return createVNode(Fragment, {
    children: [createVNode(_components.p, {
      children: "Every caching technique answers four questions: where the copy lives, who loads it on a miss, when the database sees a write, and what leaves the cache when it is full or stale. This post maps the techniques onto those questions. Each read and write policy has its own detailed post, linked in the first table."
    }), "\n", createVNode(_components.h2, {
      id: "read-and-write-policies",
      children: "Read and write policies"
    }), "\n", createVNode(_components.p, {
      children: "These five decide who loads the cache and when the database is written. Pick one per kind of data."
    }), "\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n", createVNode(_components.table, {
      children: [createVNode(_components.thead, {
        children: createVNode(_components.tr, {
          children: [createVNode(_components.th, {
            children: "Technique"
          }), createVNode(_components.th, {
            children: "Who loads the cache"
          }), createVNode(_components.th, {
            children: "When the database is written"
          }), createVNode(_components.th, {
            children: "Best for"
          }), createVNode(_components.th, {
            children: "Main risk"
          }), createVNode(_components.th, {
            children: "Details"
          })]
        })
      }), createVNode(_components.tbody, {
        children: [createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Cache-aside"
          }), createVNode(_components.td, {
            children: "Application, on a miss"
          }), createVNode(_components.td, {
            children: "Application writes the database, then deletes the key"
          }), createVNode(_components.td, {
            children: "General reads, any cache"
          }), createVNode(_components.td, {
            children: "Stale value if a delete is missed"
          }), createVNode(_components.td, {
            children: createVNode(_components.a, {
              href: "/blog/cache-aside/",
              children: "Cache-aside"
            })
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Read-through"
          }), createVNode(_components.td, {
            children: "Cache, through one loader"
          }), createVNode(_components.td, {
            children: "Application (writes are separate)"
          }), createVNode(_components.td, {
            children: "One lookup rule for every read"
          }), createVNode(_components.td, {
            children: "A slow loader slows every miss"
          }), createVNode(_components.td, {
            children: createVNode(_components.a, {
              href: "/blog/read-through/",
              children: "Read-through"
            })
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Write-through"
          }), createVNode(_components.td, {
            children: "Application, on each write"
          }), createVNode(_components.td, {
            children: "Before the write returns, with the cache"
          }), createVNode(_components.td, {
            children: "Readers must see a write at once"
          }), createVNode(_components.td, {
            children: "Two writes per update"
          }), createVNode(_components.td, {
            children: createVNode(_components.a, {
              href: "/blog/write-through/",
              children: "Write-through"
            })
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Write-behind (write-back)"
          }), createVNode(_components.td, {
            children: "Cache, on each write"
          }), createVNode(_components.td, {
            children: "Later, in batches"
          }), createVNode(_components.td, {
            children: "Write-heavy counters"
          }), createVNode(_components.td, {
            children: "Unflushed writes are lost on a crash"
          }), createVNode(_components.td, {
            children: createVNode(_components.a, {
              href: "/blog/write-behind/",
              children: "Write-behind"
            })
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Write-around"
          }), createVNode(_components.td, {
            children: "Application, on a read miss"
          }), createVNode(_components.td, {
            children: "Database only, cache skipped"
          }), createVNode(_components.td, {
            children: "Data written in bulk and rarely read back soon"
          }), createVNode(_components.td, {
            children: "A read right after a write misses"
          }), createVNode(_components.td, {
            children: createVNode(_components.a, {
              href: "/blog/write-around/",
              children: "Write-around"
            })
          })]
        })]
      })]
    }), "\n", createVNode(_components.p, {
      children: "Refresh-ahead, which reloads a hot key before it expires, is covered in the section below."
    }), "\n", createVNode(_components.h2, {
      id: "where-the-cache-lives",
      children: "Where the cache lives"
    }), "\n", createVNode(_components.p, {
      children: "The same policy behaves differently depending on where the copy sits."
    }), "\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n", createVNode(_components.table, {
      children: [createVNode(_components.thead, {
        children: createVNode(_components.tr, {
          children: [createVNode(_components.th, {
            children: "Placement"
          }), createVNode(_components.th, {
            children: "Example"
          }), createVNode(_components.th, {
            children: "Latency"
          }), createVNode(_components.th, {
            children: "Shared across instances"
          }), createVNode(_components.th, {
            children: "Main risk"
          })]
        })
      }), createVNode(_components.tbody, {
        children: [createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "In-process"
          }), createVNode(_components.td, {
            children: "Caffeine, IMemoryCache, lru-cache"
          }), createVNode(_components.td, {
            children: "Lowest, no network hop"
          }), createVNode(_components.td, {
            children: "No, each instance has its own copy"
          }), createVNode(_components.td, {
            children: "Copies drift apart"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Distributed"
          }), createVNode(_components.td, {
            children: "Redis, Memcached"
          }), createVNode(_components.td, {
            children: "One network hop"
          }), createVNode(_components.td, {
            children: "Yes"
          }), createVNode(_components.td, {
            children: "A network dependency that can fail"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Edge or HTTP"
          }), createVNode(_components.td, {
            children: "CDN, browser, Cache-Control and ETag"
          }), createVNode(_components.td, {
            children: "Lowest for the user"
          }), createVNode(_components.td, {
            children: "Yes, for public responses"
          }), createVNode(_components.td, {
            children: "Hard to purge once served"
          })]
        })]
      })]
    }), "\n", createVNode(_components.h2, {
      id: "eviction-and-expiry",
      children: "Eviction and expiry"
    }), "\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n", createVNode(_components.table, {
      children: [createVNode(_components.thead, {
        children: createVNode(_components.tr, {
          children: [createVNode(_components.th, {
            children: "Rule"
          }), createVNode(_components.th, {
            children: "Drops"
          }), createVNode(_components.th, {
            children: "Good when"
          }), createVNode(_components.th, {
            children: "Watch out for"
          })]
        })
      }), createVNode(_components.tbody, {
        children: [createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "LRU (least recently used)"
          }), createVNode(_components.td, {
            children: "The key read longest ago"
          }), createVNode(_components.td, {
            children: "Most workloads"
          }), createVNode(_components.td, {
            children: "A large scan can push out hot keys"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "LFU (least frequently used)"
          }), createVNode(_components.td, {
            children: "The key read least often"
          }), createVNode(_components.td, {
            children: "A stable hot set"
          }), createVNode(_components.td, {
            children: "New keys struggle to get in"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "TTL (time to live)"
          }), createVNode(_components.td, {
            children: "Keys older than a fixed age"
          }), createVNode(_components.td, {
            children: "Bounding staleness"
          }), createVNode(_components.td, {
            children: "Does not limit memory by itself"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "FIFO (first in, first out)"
          }), createVNode(_components.td, {
            children: "The oldest insert"
          }), createVNode(_components.td, {
            children: "Simple cases"
          }), createVNode(_components.td, {
            children: "Often evicts hot keys"
          })]
        })]
      })]
    }), "\n", createVNode(_components.h2, {
      id: "which-one-to-choose",
      children: "Which one to choose"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Start with cache-aside."
        }), " It is the simplest policy, works with any cache, and is easy to reason about."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Move to read-through"
        }), " when every read follows one loading rule and you want that rule in one place."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Add write-through"
        }), " when readers must see writes at once and you can afford two writes per update."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Use write-behind"
        }), " for write-heavy counters, where losing a few seconds of writes on a crash is acceptable."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Use write-around"
        }), " for bulk data that is rarely read back soon, so it does not push out hot keys."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Always set a TTL and a size limit,"
        }), " whatever policy you choose."]
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "the-full-pattern",
      children: "The full pattern"
    }), "\n", createVNode(_components.p, {
      children: "The sections below walk through the problem, the solution, the trade-offs and the rest of the caching toolbox in the same format as the other system design patterns."
    }), "\n", createVNode($$PatternArticle, {
      slug: "caching-techniques"
    })]
  });
}
function MDXContent(props = {}) {
  const {wrapper: MDXLayout} = props.components || ({});
  return MDXLayout ? createVNode(MDXLayout, {
    ...props,
    children: createVNode(_createMdxContent, {
      ...props
    })
  }) : _createMdxContent(props);
}

const url = "src/content/blog/caching-techniques.mdx";
const file = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/caching-techniques.mdx";
const Content = (props = {}) => MDXContent({
  ...props,
  components: { Fragment: Fragment, ...props.components, },
});
Content[Symbol.for('mdx-component')] = true;
Content[Symbol.for('astro.needsHeadRendering')] = !Boolean(frontmatter.layout);
Content.moduleId = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/caching-techniques.mdx";
__astro_tag_component__(Content, 'astro:jsx');

export { Content, Content as default, file, frontmatter, getHeadings, url };
