import { l as createVNode, F as Fragment, _ as __astro_tag_component__ } from './astro/server-BgoR1PYK.js';
import { $ as $$PatternArticle } from './PatternArticle-B6hKCiiE.js';
import 'clsx';

const frontmatter = {
  "title": "Canary Release",
  "description": "Send a small share of real traffic to a new version, compare it with the stable one, and roll back in seconds if it misbehaves.",
  "pubDate": "2026-11-01T00:00:00.000Z",
  "tags": ["System Design", "Distributed Systems", "Release & Operations", "Canary Release"],
  "category": ["Architecture", "Microservices", "System Design", "Design Patterns", "Release & Operations"],
  "draft": false,
  "featured": false
};
function getHeadings() {
  return [{
    "depth": 2,
    "slug": "aws-deployment",
    "text": "AWS deployment"
  }, {
    "depth": 2,
    "slug": "azure-deployment",
    "text": "Azure deployment"
  }];
}
function _createMdxContent(props) {
  const _components = {
    code: "code",
    h2: "h2",
    p: "p",
    strong: "strong",
    table: "table",
    tbody: "tbody",
    td: "td",
    th: "th",
    thead: "thead",
    tr: "tr",
    ...props.components
  };
  return createVNode(Fragment, {
    children: [createVNode($$PatternArticle, {
      slug: "canary-release"
    }), "\n", createVNode(_components.h2, {
      id: "aws-deployment",
      children: "AWS deployment"
    }), "\n", createVNode(_components.p, {
      children: "On AWS, the split happens in the service that already routes traffic to your compute. Choose the row that matches how you run the application."
    }), "\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n", createVNode(_components.table, {
      children: [createVNode(_components.thead, {
        children: createVNode(_components.tr, {
          children: [createVNode(_components.th, {
            children: "Setup"
          }), createVNode(_components.th, {
            children: "How to split traffic"
          }), createVNode(_components.th, {
            children: "How to roll back"
          })]
        })
      }), createVNode(_components.tbody, {
        children: [createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: createVNode(_components.strong, {
              children: "Lambda"
            })
          }), createVNode(_components.td, {
            children: ["Publish a new version, then point an alias at both versions with weighted routing. In AWS SAM, set ", createVNode(_components.code, {
              children: "DeploymentPreference"
            }), " to a canary type such as ", createVNode(_components.code, {
              children: "Canary10Percent5Minutes"
            }), ", and CodeDeploy shifts the traffic for you."]
          }), createVNode(_components.td, {
            children: ["CodeDeploy rolls back when a CloudWatch alarm listed under ", createVNode(_components.code, {
              children: "Alarms"
            }), " fires. You can also set the alias weight for the new version to 0."]
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: createVNode(_components.strong, {
              children: "ECS with CodeDeploy"
            })
          }), createVNode(_components.td, {
            children: ["Use a blue/green deployment with a canary setting such as ", createVNode(_components.code, {
              children: "CodeDeployDefault.ECSCanary10Percent5Minutes"
            }), ". The load balancer sends 10% of traffic to the new task set, waits five minutes, then moves the rest."]
          }), createVNode(_components.td, {
            children: "CodeDeploy switches back to the original task set when an alarm fires."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: createVNode(_components.strong, {
              children: "Application Load Balancer"
            })
          }), createVNode(_components.td, {
            children: "Add a forward action to the listener with two target groups and set their weights, such as 95 and 5. Turn on stickiness for the target group if a user must stay on one version."
          }), createVNode(_components.td, {
            children: "Set the new target group’s weight to 0. No redeploy is needed."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: createVNode(_components.strong, {
              children: "API Gateway (REST API)"
            })
          }), createVNode(_components.td, {
            children: ["Create a canary on a stage and set ", createVNode(_components.code, {
              children: "percentTraffic"
            }), " in ", createVNode(_components.code, {
              children: "canarySettings"
            }), ". You can also choose whether the canary uses its own stage cache."]
          }), createVNode(_components.td, {
            children: ["Set ", createVNode(_components.code, {
              children: "percentTraffic"
            }), " to 0 to send everything back to the stable deployment. Promote the canary once it holds."]
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: createVNode(_components.strong, {
              children: "EKS"
            })
          }), createVNode(_components.td, {
            children: "Use Argo Rollouts with the AWS Load Balancer Controller. The rollout steps set the weight and run analysis between steps."
          }), createVNode(_components.td, {
            children: "Argo Rollouts aborts the rollout and returns traffic to the stable ReplicaSet."
          })]
        })]
      })]
    }), "\n", createVNode(_components.p, {
      children: "Compare the two versions with per-version metrics. An ALB publishes 5XX counts and response time for each target group, so set your alarms on the canary’s target group against the stable one. For Lambda, use the version dimension on the function metrics."
    }), "\n", createVNode(_components.p, {
      children: "Avoid Route 53 weighted records for a small canary. DNS answers are cached by clients and resolvers, so a 5% weight can send far more or less traffic than intended. Use DNS weights only for coarse moves, such as between regions."
    }), "\n", createVNode(_components.h2, {
      id: "azure-deployment",
      children: "Azure deployment"
    }), "\n", createVNode(_components.p, {
      children: "On Azure, the same idea applies, but the split happens in the platform that serves the app. Pick the row that matches your hosting."
    }), "\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n", createVNode(_components.table, {
      children: [createVNode(_components.thead, {
        children: createVNode(_components.tr, {
          children: [createVNode(_components.th, {
            children: "Setup"
          }), createVNode(_components.th, {
            children: "How to split traffic"
          }), createVNode(_components.th, {
            children: "How to roll back"
          })]
        })
      }), createVNode(_components.tbody, {
        children: [createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: createVNode(_components.strong, {
              children: "App Service"
            })
          }), createVNode(_components.td, {
            children: ["Deploy the new version to a deployment slot, then set a routing percentage under ", createVNode(_components.strong, {
              children: "Testing in production"
            }), ", or run ", createVNode(_components.code, {
              children: "az webapp traffic-routing set --distribution <slot>=<percent>"
            }), ". Swap the slot into production when the canary holds."]
          }), createVNode(_components.td, {
            children: ["Run ", createVNode(_components.code, {
              children: "az webapp traffic-routing clear"
            }), ", so all traffic returns to production."]
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: createVNode(_components.strong, {
              children: "Azure Container Apps"
            })
          }), createVNode(_components.td, {
            children: "Turn on multiple-revision mode, deploy the new version as a revision, and set traffic weights across revisions, such as 95 and 5. A revision label gives the canary its own URL for testing before any traffic reaches it."
          }), createVNode(_components.td, {
            children: "Set the canary revision’s weight to 0, or deactivate the revision."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: createVNode(_components.strong, {
              children: "AKS with NGINX ingress"
            })
          }), createVNode(_components.td, {
            children: ["Keep the stable Ingress as is, and add a second Ingress for the canary with the ", createVNode(_components.code, {
              children: "nginx.ingress.kubernetes.io/canary"
            }), " annotation set to ", createVNode(_components.code, {
              children: "\"true\""
            }), " and ", createVNode(_components.code, {
              children: "canary-weight"
            }), " set to ", createVNode(_components.code, {
              children: "\"5\""
            }), ". The canary Ingress can also match a header or cookie, so testers can reach it on purpose."]
          }), createVNode(_components.td, {
            children: ["Set ", createVNode(_components.code, {
              children: "canary-weight"
            }), " to 0, or delete the canary Ingress."]
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: createVNode(_components.strong, {
              children: "AKS with a service mesh"
            })
          }), createVNode(_components.td, {
            children: "Use the Istio-based service mesh add-on and split traffic with weighted routes. Flagger can automate the steps and the metric checks."
          }), createVNode(_components.td, {
            children: "Flagger rolls back when its checks fail. Otherwise set the canary weight to 0."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: createVNode(_components.strong, {
              children: "Azure Front Door"
            })
          }), createVNode(_components.td, {
            children: "Put the stable and canary backends in one origin group and give each a weight. This also works across regions."
          }), createVNode(_components.td, {
            children: "Set the canary origin’s weight to 0."
          })]
        })]
      })]
    }), "\n", createVNode(_components.p, {
      children: "Compare the versions with Azure Monitor and Application Insights. Application Insights records an application version for each request, so set it on every release. Then its charts can split failed requests and response times by version. Create alert rules on the canary’s numbers, and let the pipeline run the rollback when they fire."
    }), "\n", createVNode(_components.p, {
      children: "As with Route 53 on AWS, avoid Traffic Manager weighted profiles for a small canary, because DNS caching makes the split rough."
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

const url = "src/content/blog/canary-release.mdx";
const file = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/canary-release.mdx";
const Content = (props = {}) => MDXContent({
  ...props,
  components: { Fragment: Fragment, ...props.components, },
});
Content[Symbol.for('mdx-component')] = true;
Content[Symbol.for('astro.needsHeadRendering')] = !Boolean(frontmatter.layout);
Content.moduleId = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/canary-release.mdx";
__astro_tag_component__(Content, 'astro:jsx');

export { Content, Content as default, file, frontmatter, getHeadings, url };
