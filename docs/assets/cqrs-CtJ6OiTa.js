import { l as createVNode, F as Fragment, _ as __astro_tag_component__ } from './astro/server-BgoR1PYK.js';
import { $ as $$PatternArticle } from './PatternArticle-B6hKCiiE.js';
import 'clsx';

const frontmatter = {
  "title": "CQRS: Separate Reads from Writes, and Live with Eventual Consistency",
  "description": "What CQRS is, how its read models stay in step with writes, what eventual consistency costs and how to handle it, whether CQRS needs two microservices, and why a read replica is not CQRS.",
  "pubDate": "2026-11-01T00:00:00.000Z",
  "tags": ["System Design", "Distributed Systems", "Data Consistency", "CQRS"],
  "category": ["Architecture", "Microservices", "System Design", "Data Consistency"],
  "draft": false,
  "featured": false,
  "readingTime": "20 min read"
};
function getHeadings() {
  return [{
    "depth": 2,
    "slug": "what-eventual-consistency-means",
    "text": "What eventual consistency means"
  }, {
    "depth": 3,
    "slug": "where-the-window-comes-from",
    "text": "Where the window comes from"
  }, {
    "depth": 2,
    "slug": "why-accept-eventual-consistency",
    "text": "Why accept eventual consistency"
  }, {
    "depth": 2,
    "slug": "when-to-use-it-and-when-not-to",
    "text": "When to use it, and when not to"
  }, {
    "depth": 2,
    "slug": "living-with-the-window",
    "text": "Living with the window"
  }, {
    "depth": 2,
    "slug": "does-cqrs-need-two-microservices",
    "text": "Does CQRS need two microservices?"
  }, {
    "depth": 2,
    "slug": "can-a-read-replica-solve-cqrs",
    "text": "Can a read replica solve CQRS?"
  }, {
    "depth": 2,
    "slug": "summary",
    "text": "Summary"
  }];
}
function _createMdxContent(props) {
  const _components = {
    a: "a",
    button: "button",
    code: "code",
    div: "div",
    figcaption: "figcaption",
    figure: "figure",
    h2: "h2",
    h3: "h3",
    li: "li",
    link: "link",
    ol: "ol",
    p: "p",
    pre: "pre",
    script: "script",
    span: "span",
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
      children: "Once you learn CQRS, three questions come up quickly. If the read side is built from events, the data on screen is out of date. Does CQRS mean two microservices, one for writes and one for reads? Cannot a read replica do the same job more simply?"
    }), "\n", createVNode(_components.p, {
      children: ["This article starts with the pattern itself, then answers those questions in order. The first is about ", createVNode(_components.strong, {
        children: "eventual consistency"
      }), ", because CQRS read models almost always rely on it. The second is about how CQRS can be deployed. The third explains why a read replica, useful as it is, does not separate the read model from the write model."]
    }), "\n", createVNode($$PatternArticle, {
      slug: "cqrs"
    }), "\n", createVNode(_components.h2, {
      id: "what-eventual-consistency-means",
      children: "What eventual consistency means"
    }), "\n", createVNode(_components.p, {
      children: ["A system is ", createVNode(_components.strong, {
        children: "eventually consistent"
      }), " when, after writes stop, every copy of the data converges to the same value. Until then, two readers can get different answers. The guarantee is about the end state. It does not promise a time limit, although in a healthy system the window is usually milliseconds to a few seconds."]
    }), "\n", createVNode(_components.p, {
      children: ["Compare it with ", createVNode(_components.strong, {
        children: "strong consistency"
      }), ". Under strong consistency, once a write returns success, every later read sees that write. Under eventual consistency, a read that happens shortly after the write may still see the old value. Nothing is broken. The copy has not caught up yet."]
    }), "\n", createVNode(_components.p, {
      children: "Here is one order, from the moment the customer pays:"
    }), "\n", createVNode(_components.div, {
      class: "expressive-code",
      children: [createVNode(_components.link, {
        rel: "stylesheet",
        href: "/assets/ec.y0rd3.css"
      }), createVNode(_components.script, {
        type: "module",
        src: "/assets/ec.0vx5m.js"
      }), createVNode(_components.figure, {
        class: "frame",
        children: [createVNode(_components.figcaption, {
          class: "header"
        }), createVNode(_components.pre, {
          "data-language": "text",
          children: createVNode(_components.code, {
            children: [createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#e1e4e8",
                    "--1": "#24292e"
                  },
                  children: "t = 0 ms     POST /orders/42/pay    → write model commits \"PAID\", event saved to outbox"
                })
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#e1e4e8",
                    "--1": "#24292e"
                  },
                  children: "t = 8 ms     GET  /orders/42        → read model still says \"PENDING\"   (stale, not wrong)"
                })
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#e1e4e8",
                    "--1": "#24292e"
                  },
                  children: "t = 35 ms    event published to the broker"
                })
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#e1e4e8",
                    "--1": "#24292e"
                  },
                  children: "t = 60 ms    projector updates the order view to \"PAID\""
                })
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#e1e4e8",
                    "--1": "#24292e"
                  },
                  children: "t = 61 ms    GET  /orders/42        → \"PAID\"                            (converged)"
                })
              })
            })]
          })
        }), createVNode(_components.div, {
          class: "copy",
          children: [createVNode(_components.div, {
            "aria-live": "polite"
          }), createVNode(_components.button, {
            title: "Copy to clipboard",
            "data-copied": "Copied!",
            "data-code": "t = 0 ms     POST /orders/42/pay    → write model commits \"PAID\", event saved to outboxt = 8 ms     GET  /orders/42        → read model still says \"PENDING\"   (stale, not wrong)t = 35 ms    event published to the brokert = 60 ms    projector updates the order view to \"PAID\"t = 61 ms    GET  /orders/42        → \"PAID\"                            (converged)",
            children: createVNode(_components.div, {})
          })]
        })]
      })]
    }), "\n", createVNode(_components.p, {
      children: "The read at 8 ms does not return an error. It returns the state the read model had when it last applied an event. From the customer’s point of view, the page simply has not refreshed yet."
    }), "\n", createVNode(_components.h3, {
      id: "where-the-window-comes-from",
      children: "Where the window comes from"
    }), "\n", createVNode(_components.p, {
      children: "Each step between the write and the read model adds delay:"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "The outbox relay"
        }), " polls for new rows, or waits for a change-data-capture stream to deliver them."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "The broker"
        }), " holds the event until a consumer takes it."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "The projector"
        }), " does the work of updating the view, often with other events queued in front of it."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Retries and failures"
        }), " add time. A message that fails and is retried can sit behind its successors, or be parked in a dead-letter queue until someone fixes it."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Load"
        }), " makes every step slower. A backlog during a sale can turn a 50 ms window into a 30 second one."]
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: "Two properties matter when you build on top of this:"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Ordering."
        }), " Events for the same order should be applied in order. If ", createVNode(_components.code, {
          children: "OrderShipped"
        }), " is applied before ", createVNode(_components.code, {
          children: "OrderPaid"
        }), ", the view can show a shipped order that was never paid. Brokers usually guarantee order only within a partition, so partition by the aggregate ID."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Duplicates."
        }), " Most brokers deliver at least once. A projector will sometimes see the same event twice. It must produce the same result when it does, which means it has to be idempotent. The ", createVNode(_components.a, {
          href: "/blog/idempotent-consumer/",
          children: "idempotent consumer"
        }), " pattern covers this in detail."]
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: "A projector can enforce both properties in one statement. It keeps a version on each row and applies an event only if the event is newer than what the row already holds:"
    }), "\n", createVNode(_components.div, {
      class: "expressive-code",
      children: createVNode(_components.figure, {
        class: "frame",
        children: [createVNode(_components.figcaption, {
          class: "header"
        }), createVNode(_components.pre, {
          "data-language": "sql",
          children: createVNode(_components.code, {
            children: [createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "-- Apply an OrderPaid event to the order view."
                })
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "-- A duplicate or an older event matches no rows and changes nothing."
                })
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "INSERT INTO"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " order_view (order_id, "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "status"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ", "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "version"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ")"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "VALUES"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " ($"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "1"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ", "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "'PAID'"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ", $"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "2"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ")"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "ON"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " CONFLICT (order_id) DO "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "UPDATE"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: "  "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "SET"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "status"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "  "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "="
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "EXCLUDED"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "."
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "status"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ","
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: "      "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "version"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "="
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "EXCLUDED"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "."
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "version"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: "  "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "WHERE"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "order_view"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "."
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "version"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "<"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "EXCLUDED"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "."
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "version"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ";"
                })]
              })
            })]
          })
        }), createVNode(_components.div, {
          class: "copy",
          children: [createVNode(_components.div, {
            "aria-live": "polite"
          }), createVNode(_components.button, {
            title: "Copy to clipboard",
            "data-copied": "Copied!",
            "data-code": "-- Apply an OrderPaid event to the order view.-- A duplicate or an older event matches no rows and changes nothing.INSERT INTO order_view (order_id, status, version)VALUES ($1, 'PAID', $2)ON CONFLICT (order_id) DO UPDATE  SET status  = EXCLUDED.status,      version = EXCLUDED.version  WHERE order_view.version < EXCLUDED.version;",
            children: createVNode(_components.div, {})
          })]
        })]
      })
    }), "\n", createVNode(_components.p, {
      children: "The version comes from the write model. Each change to an order increments it, and the event carries the new value."
    }), "\n", createVNode(_components.h2, {
      id: "why-accept-eventual-consistency",
      children: "Why accept eventual consistency"
    }), "\n", createVNode(_components.p, {
      children: "Strong consistency across a write model and its read models means one of two things. Either both are updated in the same transaction, which couples them, or every read waits on the write path. Both costs grow with the system. Eventual consistency buys three things:"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Independent scaling."
        }), " The read side can grow with read traffic while the write side stays small. A spike in dashboard queries does not slow checkout."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Availability."
        }), " If the write side is busy or briefly down, the read side keeps serving the last good state. If the read side is down, writes still succeed and the events wait in the broker."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Shape for the screen."
        }), " A read model can hold exactly the fields one screen needs, already joined and sorted. No query has to join five tables at request time."]
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: "The cost is that the UI and the business must be designed to show a state that is a little behind."
    }), "\n", createVNode(_components.h2, {
      id: "when-to-use-it-and-when-not-to",
      children: "When to use it, and when not to"
    }), "\n", createVNode(_components.p, {
      children: createVNode(_components.strong, {
        children: "Accept eventual consistency when:"
      })
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: "A few seconds of staleness is invisible to the user. Examples are order history, search results, a dashboard, a customer’s list of past invoices, a notification feed, and a product catalogue."
      }), "\n", createVNode(_components.li, {
        children: "The view is read far more often than the data changes, and reads and writes have very different load."
      }), "\n", createVNode(_components.li, {
        children: "The same data is needed in several shapes or places, such as a search index, a report and a mobile API."
      }), "\n", createVNode(_components.li, {
        children: "Data comes from more than one service, and you do not want to join across service boundaries at request time."
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: createVNode(_components.strong, {
        children: "Do not accept it when:"
      })
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: "The decision uses the value you are about to change. A stock check before a sale, a balance check before a withdrawal, a seat check before a booking and a uniqueness check for a username all need the current value. A stale read lets two customers buy the last item or register the same name."
      }), "\n", createVNode(_components.li, {
        children: "The user must see their own change immediately, and the UI has no way to hide the gap. Without a design for it, the customer will press “save” again and again."
      }), "\n", createVNode(_components.li, {
        children: ["The rule is an invariant that spans several aggregates and must never be seen half-done. That belongs in one transaction, or in a ", createVNode(_components.a, {
          href: "/blog/saga/",
          children: "saga"
        }), " that models the intermediate states on purpose."]
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: "The useful question is not “is my data eventually consistent?” It is “which reads can show a past state, and which decisions must use the current one?” Answer that per read, not for the whole system."
    }), "\n", createVNode(_components.h2, {
      id: "living-with-the-window",
      children: "Living with the window"
    }), "\n", createVNode(_components.p, {
      children: "Eventual consistency is easier to build on when you handle the gap on purpose:"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Return the new state, or a version, from the write."
        }), " A command that succeeds can return the updated resource or its version. The client can show that value right away and does not need to re-read."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: ["Use ", createVNode(_components.code, {
            children: "202 Accepted"
          }), " where the work is async."]
        }), " Return a status URL, and let the client poll it, or receive a push when the view is ready."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Model the intermediate states."
        }), " “Payment received, confirming” is a real state, and the UI can show it. Hiding the gap behind a spinner that never ends is worse than a visible “processing”."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Wait for the version when the user needs their own write."
        }), " After a write, the client can ask the read side to serve only once it has reached the version the write produced. If it has not, the client waits briefly or falls back to the write side for that one read. This gives read-your-writes without making every read strong."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Monitor the lag in seconds."
        }), " Measure the age of the newest event the projector has applied, and alert when it grows. A lag that is steady at 50 ms is normal. A lag that climbs is an incident."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Plan for rebuilds."
        }), " If the read model is derived from events, you should be able to drop it and rebuild it from the log. Keep the events long enough for that, and make the projector idempotent so a replay is safe."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Reconcile money and counts."
        }), " Where a total must be exact, run a periodic job that compares the read model with the write model and corrects drift. Eventual consistency converges only if every event is applied, so a reconciliation job catches the cases where one was lost."]
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "does-cqrs-need-two-microservices",
      children: "Does CQRS need two microservices?"
    }), "\n", createVNode(_components.p, {
      children: ["No. This is the most common misreading of CQRS. CQRS separates the ", createVNode(_components.strong, {
        children: "model"
      }), " used to change data from the ", createVNode(_components.strong, {
        children: "model"
      }), " used to read it. It does not say where those models run. You can deploy them in one process, in one database, or in two services. The choice depends on what you need to scale, who owns each part, and how much operational work you can carry."]
    }), "\n", createVNode(_components.p, {
      children: "There are four common shapes, from simplest to most separated:"
    }), "\n", createVNode(_components.ol, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Separate handlers, same database."
        }), " One service has a command handler that writes normalised tables and a query handler that reads them, or reads a database view. The read side is not separate storage, but the code is separate. Consistency is immediate."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Separate read tables, same transaction."
        }), " The command handler updates the write tables and a denormalised read table in one database transaction. The read model is consistent as soon as the write commits. The cost is a slower write, and the read table must be kept in step with the write code."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Separate read store, fed asynchronously."
        }), " The service writes to its database, publishes an event through the ", createVNode(_components.a, {
          href: "/blog/transactional-outbox-pattern/",
          children: "transactional outbox"
        }), ", and a projector in the same service updates a different store, such as a search index or a cache. This is where eventual consistency starts."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Two services."
        }), " A write service owns the write database and publishes events. A read service owns its own read store, and its projector builds the views from those events. Each side can be deployed, scaled and owned on its own."]
      }), "\n"]
    }), "\n", createVNode(_components.div, {
      class: "expressive-code",
      children: createVNode(_components.figure, {
        class: "frame",
        children: [createVNode(_components.figcaption, {
          class: "header"
        }), createVNode(_components.pre, {
          "data-language": "mermaid",
          children: createVNode(_components.code, {
            children: [createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "flowchart LR"
                })
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "client[\"Client\"] -->|\"commands\"| cmd[\"Order write service\"]"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "cmd --> wdb[(\"Write DB\")]"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "cmd -->|\"outbox → broker\"| bus{{\"Events\"}}"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "bus --> proj[\"Order read service<br/>projector\"]"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "proj --> rdb[(\"Read store\")]"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "client -->|\"queries\"| qry[\"Order read service\"]"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "qry --> rdb"
                })]
              })
            })]
          })
        }), createVNode(_components.div, {
          class: "copy",
          children: [createVNode(_components.div, {
            "aria-live": "polite"
          }), createVNode(_components.button, {
            title: "Copy to clipboard",
            "data-copied": "Copied!",
            "data-code": "flowchart LR  client[\"Client\"] -->|\"commands\"| cmd[\"Order write service\"]  cmd --> wdb[(\"Write DB\")]  cmd -->|\"outbox → broker\"| bus{{\"Events\"}}  bus --> proj[\"Order read service<br/>projector\"]  proj --> rdb[(\"Read store\")]  client -->|\"queries\"| qry[\"Order read service\"]  qry --> rdb",
            children: createVNode(_components.div, {})
          })]
        })]
      })
    }), "\n", createVNode(_components.p, {
      children: "Events are the usual way to keep the read side in step, but they are not required. Shapes 1 and 2 sync inside one transaction, and shape 3 can use change-data-capture instead of an application-level event. What CQRS requires is that the read side is built for reading, and that it is derived from the write side in a way you can name and reason about."
    }), "\n", createVNode(_components.p, {
      children: "Two services are worth the cost when one of these is true:"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: "The read and write sides need very different scaling, and one of them cannot share the other’s runtime."
      }), "\n", createVNode(_components.li, {
        children: "Different teams own the two sides and need to release independently."
      }), "\n", createVNode(_components.li, {
        children: "The read side needs a different technology, such as a search engine, a graph store or a cache, that the write side should not depend on."
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: "Otherwise, start with shape 1 or 2. You can move a read model out later, once the boundaries are clear. Splitting into two services first, before you know the boundaries, usually means carrying the cost of eventual consistency and distributed deployment without the benefit."
    }), "\n", createVNode(_components.h2, {
      id: "can-a-read-replica-solve-cqrs",
      children: "Can a read replica solve CQRS?"
    }), "\n", createVNode(_components.p, {
      children: "A read replica solves a real problem, but it is not CQRS. It scales the reads of one model. CQRS gives the reads a different model. Here is why a replica cannot do that."
    }), "\n", createVNode(_components.p, {
      children: ["A ", createVNode(_components.strong, {
        children: "streaming replica"
      }), " is a byte-for-byte copy of the primary. It has the same tables, the same columns, the same indexes and the same normalised shape. Its job is to replay the primary’s write-ahead log, so a query on the replica sees the same data in the same structure. You cannot tell it to add a denormalised table, a different index, or a different column layout. The replica must match the primary exactly."]
    }), "\n", createVNode(_components.p, {
      children: "That is the first gap. The core of CQRS is that the read side has a shape built for the screen. A replica offers the write model’s shape, with its joins and its normalisation, to every reader."
    }), "\n", createVNode(_components.p, {
      children: "The second gap is the transformation. In CQRS, a projector reads events and derives a new view. Work happens between the write and the read. A replica has no such step. It copies data as it is, without transforming it."
    }), "\n", createVNode(_components.p, {
      children: "The third gap is the store. A replica is always the same kind of database as the primary. CQRS allows the read side to be a different kind of store, such as a search index, a document database or a cache. A replica cannot be any of these."
    }), "\n", createVNode(_components.p, {
      children: "The fourth gap is ownership. A replica belongs to the same database, the same schema, the same team and the same deployment. Changing the read shape still means changing the write model. CQRS lets the read side change without touching the write side."
    }), "\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n", createVNode(_components.table, {
      children: [createVNode(_components.thead, {
        children: createVNode(_components.tr, {
          children: [createVNode(_components.th, {}), createVNode(_components.th, {
            children: "Read replica"
          }), createVNode(_components.th, {
            children: "CQRS read model"
          })]
        })
      }), createVNode(_components.tbody, {
        children: [createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Schema"
          }), createVNode(_components.td, {
            children: "Identical to the primary"
          }), createVNode(_components.td, {
            children: "Designed for one query or screen"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Store"
          }), createVNode(_components.td, {
            children: "Same database engine"
          }), createVNode(_components.td, {
            children: "Can be any store"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "How it is built"
          }), createVNode(_components.td, {
            children: "Byte-level copy of the write-ahead log"
          }), createVNode(_components.td, {
            children: "A projector transforms events"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Staleness comes from"
          }), createVNode(_components.td, {
            children: "Replication transport and load"
          }), createVNode(_components.td, {
            children: "A designed pipeline, visible in versions and lag metrics"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Adds read capacity"
          }), createVNode(_components.td, {
            children: "Yes"
          }), createVNode(_components.td, {
            children: "Yes"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Changes the read shape without the write model"
          }), createVNode(_components.td, {
            children: "No"
          }), createVNode(_components.td, {
            children: "Yes"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Can be owned separately"
          }), createVNode(_components.td, {
            children: "No"
          }), createVNode(_components.td, {
            children: "Yes, if it is a separate service"
          })]
        })]
      })]
    }), "\n", createVNode(_components.p, {
      children: "The replica and the CQRS read model both add read capacity, which is why people confuse them. They solve different problems. A replica is the right answer when the problem is “too many reads hit one model”. CQRS is the right answer when the problem is “the reads need a different model than the writes”."
    }), "\n", createVNode(_components.p, {
      children: ["There is one place where the line blurs. ", createVNode(_components.strong, {
        children: "Logical replication"
      }), ", or change-data-capture, can stream changes from the primary to a database with a different schema. If you use it to build a table shaped for a screen, you have built a projection. At that point you are doing CQRS, with the replication stream as the event source. The difference is in intent. A replica copies the write model. A projection builds a read model."]
    }), "\n", createVNode(_components.p, {
      children: ["The ", createVNode(_components.a, {
        href: "/blog/read-replicas/",
        children: "read replicas"
      }), " post covers how to use a physical replica well, including the lag it introduces and how to route reads safely. Use it when the write model is fine and the reads simply overwhelm it."]
    }), "\n", createVNode(_components.h2, {
      id: "summary",
      children: "Summary"
    }), "\n", createVNode(_components.p, {
      children: "CQRS separates the model that changes data from the model that reads it. Read models are built from the write side after the fact, so they rely on eventual consistency: copies converge after a short delay, and readers may see the older state until they do. Accept that for views where a few seconds of staleness is invisible. Do not accept it for decisions that must use the value being changed. Handle the gap on purpose: return versions from writes, model the intermediate states, and monitor the lag."
    }), "\n", createVNode(_components.p, {
      children: "CQRS does not require two microservices. It separates models, not deployments. Start with separate handlers or separate read tables in the same database, and split into services when scaling, ownership or technology give you a concrete reason."
    }), "\n", createVNode(_components.p, {
      children: "A read replica is not CQRS. It is a byte-level copy of the same model, so it can add read capacity but cannot change the shape of the reads, transform the data, or use a different store. If the reads need a different model, build a projection. If the reads only need more capacity, add a replica."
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

const url = "src/content/blog/cqrs.mdx";
const file = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/cqrs.mdx";
const Content = (props = {}) => MDXContent({
  ...props,
  components: { Fragment: Fragment, ...props.components, },
});
Content[Symbol.for('mdx-component')] = true;
Content[Symbol.for('astro.needsHeadRendering')] = !Boolean(frontmatter.layout);
Content.moduleId = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/cqrs.mdx";
__astro_tag_component__(Content, 'astro:jsx');

export { Content, Content as default, file, frontmatter, getHeadings, url };
