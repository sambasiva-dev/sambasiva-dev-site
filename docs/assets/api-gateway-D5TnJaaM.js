import { l as createVNode, F as Fragment, _ as __astro_tag_component__ } from './astro/server-BgoR1PYK.js';
import { $ as $$PatternArticle } from './PatternArticle-BnXqaTcw.js';
import 'clsx';

const frontmatter = {
  "title": "API Gateway",
  "description": "Put one entry point in front of many services, so authentication, routing and rate limits live in one place.",
  "pubDate": "2026-11-01T00:00:00.000Z",
  "tags": ["System Design", "Distributed Systems", "API Gateway"],
  "category": ["Architecture", "Microservices", "System Design", "API"],
  "draft": false,
  "featured": false
};
function getHeadings() {
  return [{
    "depth": 2,
    "slug": "minimum-functionality-of-an-api-gateway",
    "text": "Minimum functionality of an API gateway"
  }, {
    "depth": 2,
    "slug": "azure-deployment",
    "text": "Azure deployment"
  }, {
    "depth": 3,
    "slug": "how-the-vnet-keeps-the-azure-services-private",
    "text": "How the VNet keeps the Azure services private"
  }, {
    "depth": 2,
    "slug": "aws-deployment",
    "text": "AWS deployment"
  }, {
    "depth": 3,
    "slug": "how-the-vpc-keeps-the-aws-services-private",
    "text": "How the VPC keeps the AWS services private"
  }, {
    "depth": 2,
    "slug": "open-source-api-gateways-you-can-deploy",
    "text": "Open-source API gateways you can deploy"
  }];
}
function _createMdxContent(props) {
  const _components = {
    a: "a",
    code: "code",
    h2: "h2",
    h3: "h3",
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
    children: [createVNode($$PatternArticle, {
      slug: "api-gateway"
    }), "\n", createVNode(_components.h2, {
      id: "minimum-functionality-of-an-api-gateway",
      children: "Minimum functionality of an API gateway"
    }), "\n", createVNode(_components.p, {
      children: "Every gateway, managed or open source, should cover this baseline. Anything beyond it is a bonus. Anything below it belongs in the services."
    }), "\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n", createVNode(_components.table, {
      children: [createVNode(_components.thead, {
        children: createVNode(_components.tr, {
          children: [createVNode(_components.th, {
            children: "Capability"
          }), createVNode(_components.th, {
            children: "What it does"
          }), createVNode(_components.th, {
            children: "Starting point (example values)"
          })]
        })
      }), createVNode(_components.tbody, {
        children: [createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Routing"
          }), createVNode(_components.td, {
            children: "Matches the host, path, header or method, then forwards the request to the right service or version. Unknown routes return 404 at the edge."
          }), createVNode(_components.td, {
            children: [createVNode(_components.code, {
              children: "/api/v1/orders/*"
            }), " goes to the orders service"]
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Reverse proxying"
          }), createVNode(_components.td, {
            children: ["Accepts the client connection, opens its own connection to the upstream, and hides internal addresses. Adds ", createVNode(_components.code, {
              children: "X-Forwarded-For"
            }), ", ", createVNode(_components.code, {
              children: "X-Forwarded-Proto"
            }), " and a request ID."]
          }), createVNode(_components.td, {
            children: "Drop client-supplied internal headers"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Authentication"
          }), createVNode(_components.td, {
            children: "Verifies the caller. Validates OAuth 2.0 or OpenID Connect access tokens (signature, issuer, audience, expiry), API keys, or client certificates (mTLS)."
          }), createVNode(_components.td, {
            children: "Accept only the expected issuer and audience. Cache the signing keys."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Authorization"
          }), createVNode(_components.td, {
            children: "Checks coarse permissions for each route, such as a scope or role. Record-level rules stay in the service."
          }), createVNode(_components.td, {
            children: "Deny by default. Each route declares its required scope."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Rate limiting"
          }), createVNode(_components.td, {
            children: ["Caps how many requests one client, API key or IP can make in a time window. Rejected requests get ", createVNode(_components.code, {
              children: "429 Too Many Requests"
            }), " and a ", createVNode(_components.code, {
              children: "Retry-After"
            }), " header."]
          }), createVNode(_components.td, {
            children: "For example, 100 requests per minute per API key, with a small burst allowance"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Throttling"
          }), createVNode(_components.td, {
            children: "Protects backends from overload across all clients. Limits concurrent requests and total throughput, and can queue or slow bursts instead of rejecting them."
          }), createVNode(_components.td, {
            children: "Maximum concurrent requests per upstream"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "SSL/TLS termination"
          }), createVNode(_components.td, {
            children: "Decrypts HTTPS at the gateway, so certificates are managed in one place. Re-encrypt to upstreams, or use mTLS inside the network, when traffic crosses a trust boundary."
          }), createVNode(_components.td, {
            children: "TLS 1.2 minimum, TLS 1.3 preferred. HSTS on public hosts."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Logging"
          }), createVNode(_components.td, {
            children: "Writes one structured access log per request: request ID, client, route, status, total latency, upstream latency and size. Never log tokens, passwords or full bodies."
          }), createVNode(_components.td, {
            children: "JSON logs shipped to a central store"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Metrics"
          }), createVNode(_components.td, {
            children: "Tracks request rate, 4xx and 5xx error rates, latency percentiles (p50, p95, p99), rate-limit rejections and upstream health."
          }), createVNode(_components.td, {
            children: "Alert on p99 latency and the 5xx rate"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Connection timeout"
          }), createVNode(_components.td, {
            children: "Limits how long the gateway waits to open a connection to an upstream. Fails fast when a service is down."
          }), createVNode(_components.td, {
            children: "1 to 3 seconds"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Read timeout"
          }), createVNode(_components.td, {
            children: "Limits how long the gateway waits for the upstream response after sending the request. Stops slow services from holding gateway workers."
          }), createVNode(_components.td, {
            children: "2 to 5 seconds for reads, longer only for known slow endpoints"
          })]
        })]
      })]
    }), "\n", createVNode(_components.p, {
      children: ["Set the gateway timeout shorter than the client’s timeout. The gateway can then return a clear ", createVNode(_components.code, {
        children: "504 Gateway Timeout"
      }), ", instead of the client giving up first and retrying. Base the values on the measured p99 latency of each route, not on a fixed standard."]
    }), "\n", createVNode(_components.h2, {
      id: "azure-deployment",
      children: "Azure deployment"
    }), "\n", createVNode(_components.p, {
      children: ["On Azure, the gateway is usually ", createVNode(_components.strong, {
        children: "Azure API Management (APIM)"
      }), ", with ", createVNode(_components.strong, {
        children: "Azure Front Door"
      }), " at the edge for global routing and WAF protection."]
    }), "\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n", createVNode(_components.table, {
      children: [createVNode(_components.thead, {
        children: createVNode(_components.tr, {
          children: [createVNode(_components.th, {
            children: "Capability"
          }), createVNode(_components.th, {
            children: "Azure service or feature"
          })]
        })
      }), createVNode(_components.tbody, {
        children: [createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Routing and reverse proxying"
          }), createVNode(_components.td, {
            children: "APIM APIs, operations and backends"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Authentication"
          }), createVNode(_components.td, {
            children: ["Microsoft Entra ID issues the tokens. APIM’s ", createVNode(_components.code, {
              children: "validate-jwt"
            }), " policy checks them."]
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Authorization"
          }), createVNode(_components.td, {
            children: [createVNode(_components.code, {
              children: "validate-jwt"
            }), " checks required scopes or claims. ", createVNode(_components.code, {
              children: "check-header"
            }), " covers simple key checks."]
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Rate limiting"
          }), createVNode(_components.td, {
            children: [createVNode(_components.code, {
              children: "rate-limit-by-key"
            }), " and ", createVNode(_components.code, {
              children: "quota-by-key"
            }), " policies, keyed by subscription, client or IP"]
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Throttling"
          }), createVNode(_components.td, {
            children: [createVNode(_components.code, {
              children: "limit-concurrency"
            }), " policy to cap concurrent requests to a backend"]
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "TLS termination"
          }), createVNode(_components.td, {
            children: "Azure Front Door (with WAF) at the edge. APIM custom domains with certificates from Azure Key Vault."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Logging and metrics"
          }), createVNode(_components.td, {
            children: "APIM diagnostic settings sent to Azure Monitor (Log Analytics). Application Insights for request telemetry."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Read timeout"
          }), createVNode(_components.td, {
            children: [createVNode(_components.code, {
              children: "timeout"
            }), " attribute on the ", createVNode(_components.code, {
              children: "forward-request"
            }), " policy"]
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Connection timeout"
          }), createVNode(_components.td, {
            children: "Set on the backend’s load balancer or ingress, such as AKS or Application Gateway"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Private backends"
          }), createVNode(_components.td, {
            children: "APIM in VNet mode, reaching AKS, Container Apps or App Service through private networking"
          })]
        })]
      })]
    }), "\n", createVNode("figure", {
      class: "post-figure",
      children: [createVNode("img", {
        src: "/blog/api-gateway/azure-private-architecture.svg",
        alt: "Azure architecture. Clients reach Azure Front Door, which passes traffic to API Management inside a virtual network. API Management is the only component that can call the application subnet. The application subnet reaches the data subnet only through a private endpoint. Direct client access to the services is blocked.",
        width: "1200",
        height: "800",
        loading: "lazy"
      }), createVNode("figcaption", {
        children: "Azure: Front Door and API Management are the only public entry points. Each backend subnet accepts traffic from one subnet only."
      })]
    }), "\n", createVNode(_components.p, {
      children: "Front Door adds value when clients are global or you need a WAF at the edge. For a single-region internal API, APIM alone can be enough."
    }), "\n", createVNode(_components.p, {
      children: [createVNode(_components.strong, {
        children: "Apigee alternative on Azure."
      }), " Apigee is a commercial API management platform from Google Cloud, not an open-source gateway. If your organization already uses it, run ", createVNode(_components.strong, {
        children: "Apigee hybrid on AKS"
      }), " inside the same VNet. The runtime then sits next to the services, the NSG rules below still apply, and you keep Apigee’s policies and developer portal. Apigee X runs on Google Cloud, so it adds a cross-cloud hop to services hosted on Azure. Use hybrid instead."]
    }), "\n", createVNode(_components.h3, {
      id: "how-the-vnet-keeps-the-azure-services-private",
      children: "How the VNet keeps the Azure services private"
    }), "\n", createVNode(_components.p, {
      children: "The traffic path is fixed: internet, then Front Door, then APIM, then the application subnet, then the data subnet. No other route into the virtual network exists."
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "No public IPs on backends."
        }), " AKS runs as a private cluster behind an internal load balancer. Container Apps uses an internal environment. App Service has public network access turned off and is reached only through a private endpoint."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "One caller per subnet."
        }), " ", createVNode(_components.code, {
          children: "snet-app"
        }), " accepts TCP 443 only from ", createVNode(_components.code, {
          children: "snet-apim"
        }), ". ", createVNode(_components.code, {
          children: "snet-data"
        }), " accepts 1433 only from ", createVNode(_components.code, {
          children: "snet-app"
        }), ". Each subnet has its own network security group (NSG)."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Add explicit denies."
        }), " Default NSG rules allow traffic from anywhere inside the VNet, so one subnet can still reach another. Add deny rules for the other subnets, and keep the allow rule for the APIM subnet above them."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "APIM is the only door."
        }), " APIM runs in external VNet mode, so it has a public IP. Stop clients from calling that IP directly: a policy should reject requests that lack the ", createVNode(_components.code, {
          children: "X-Azure-FDID"
        }), " header Front Door sends, so only Front Door can reach APIM."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Allow only the APIM management traffic it needs."
        }), " APIM requires inbound management traffic from the ", createVNode(_components.code, {
          children: "ApiManagement"
        }), " service tag on the port Microsoft documents (3443 for VNet mode). Add exactly that rule and keep everything else denied."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Private DNS."
        }), " Private endpoints need Private DNS zones linked to the VNet, so service names resolve to private IPs inside the network."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Controlled outbound."
        }), " Send outbound traffic from the application subnet through a NAT gateway or Azure Firewall, so a compromised service cannot call arbitrary internet hosts."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Defense in depth."
        }), " The network is one layer. Backends still validate the Entra ID token audience, and they use managed identities instead of stored database passwords."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Verify it."
        }), " From outside the VNet, a direct call to a service’s private address or host name must fail. NSG flow logs show the denied attempts."]
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "aws-deployment",
      children: "AWS deployment"
    }), "\n", createVNode(_components.p, {
      children: ["On AWS, the gateway is ", createVNode(_components.strong, {
        children: "Amazon API Gateway"
      }), ". Choose the REST API type when you need usage plans and API keys, and the HTTP API type when you need lower cost and JWT authorizers."]
    }), "\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n", createVNode(_components.table, {
      children: [createVNode(_components.thead, {
        children: createVNode(_components.tr, {
          children: [createVNode(_components.th, {
            children: "Capability"
          }), createVNode(_components.th, {
            children: "AWS service or feature"
          })]
        })
      }), createVNode(_components.tbody, {
        children: [createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Routing and reverse proxying"
          }), createVNode(_components.td, {
            children: "API Gateway routes and integrations. Application Load Balancer for path routing to containers."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Authentication"
          }), createVNode(_components.td, {
            children: "JWT authorizer (HTTP API) with Amazon Cognito or any OIDC provider. Lambda authorizer for custom logic."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Authorization"
          }), createVNode(_components.td, {
            children: "JWT scope checks in the authorizer. Lambda authorizer returns an allow or deny policy."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Rate limiting and throttling"
          }), createVNode(_components.td, {
            children: "REST API usage plans with API keys (rate, burst and quota). Route and stage throttling on both API types. AWS WAF rate-based rules by IP."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "TLS termination"
          }), createVNode(_components.td, {
            children: "Custom domain name with an AWS Certificate Manager (ACM) certificate. CloudFront optional, for edge caching and TLS."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Logging"
          }), createVNode(_components.td, {
            children: "API Gateway access logs to Amazon CloudWatch Logs"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Metrics"
          }), createVNode(_components.td, {
            children: ["CloudWatch metrics: ", createVNode(_components.code, {
              children: "Count"
            }), ", ", createVNode(_components.code, {
              children: "4XXError"
            }), ", ", createVNode(_components.code, {
              children: "5XXError"
            }), ", ", createVNode(_components.code, {
              children: "Latency"
            }), " and ", createVNode(_components.code, {
              children: "IntegrationLatency"
            })]
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Read timeout"
          }), createVNode(_components.td, {
            children: "API Gateway integration timeout, capped at about 30 seconds. Use asynchronous patterns for longer work."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Connection timeout"
          }), createVNode(_components.td, {
            children: "Set on the target load balancer and in the service."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Private backends"
          }), createVNode(_components.td, {
            children: "VPC Link connects API Gateway to an internal Application or Network Load Balancer"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Edge protection"
          }), createVNode(_components.td, {
            children: "AWS WAF managed rules, AWS Shield Standard (included), Amazon Route 53 for DNS"
          })]
        })]
      })]
    }), "\n", createVNode("figure", {
      class: "post-figure",
      children: [createVNode("img", {
        src: "/blog/api-gateway/aws-private-architecture.svg",
        alt: "AWS architecture. Clients reach Route 53, AWS WAF and Amazon API Gateway. API Gateway enters the VPC only through a VPC Link to an internal load balancer. Orders and payments services run in private subnets that accept traffic only from the load balancer. Data subnets have no internet route. Direct client access to the services is blocked.",
        width: "1200",
        height: "800",
        loading: "lazy"
      }), createVNode("figcaption", {
        children: "AWS: API Gateway and WAF are the only public entry points. Services and data have no route in from the internet."
      })]
    }), "\n", createVNode(_components.p, {
      children: "AWS WAF attaches directly to REST APIs. HTTP APIs need a WAF in front of them, which usually means CloudFront. HTTP APIs also don’t support usage plans, so per-client quotas need a REST API or a custom counter."
    }), "\n", createVNode(_components.p, {
      children: [createVNode(_components.strong, {
        children: "Apigee alternative on AWS."
      }), " Apigee is a commercial API management platform from Google Cloud, not an open-source gateway. If your organization already uses it, run ", createVNode(_components.strong, {
        children: "Apigee hybrid on Amazon EKS"
      }), " inside your VPC. The runtime then sits in the private subnets, the security group chain below still applies, and you keep Apigee’s policies and developer portal. Apigee X runs on Google Cloud, so it reaches AWS services across clouds. Hybrid on EKS keeps the traffic inside AWS."]
    }), "\n", createVNode(_components.h3, {
      id: "how-the-vpc-keeps-the-aws-services-private",
      children: "How the VPC keeps the AWS services private"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "No public IPs and no internet route."
        }), " Services run in private subnets. Their route tables have no route to an internet gateway. Add a NAT gateway only if a service must call out."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "One entry: VPC Link."
        }), " API Gateway reaches the VPC only through a VPC Link to an internal load balancer. Nothing in the VPC is internet-facing."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Reference security groups, not IP ranges."
        }), " ", createVNode(_components.code, {
          children: "sg-alb"
        }), " accepts 443 only from ", createVNode(_components.code, {
          children: "sg-vpclink"
        }), ". ", createVNode(_components.code, {
          children: "sg-orders"
        }), " accepts 8080 only from ", createVNode(_components.code, {
          children: "sg-alb"
        }), ". Because the rules name groups, only that load balancer can connect, even when IP addresses change."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Data reached only by app security groups."
        }), " ", createVNode(_components.code, {
          children: "sg-data"
        }), " accepts 5432 only from ", createVNode(_components.code, {
          children: "sg-orders"
        }), " and ", createVNode(_components.code, {
          children: "sg-payments"
        }), ". Aurora gets no public endpoint. DynamoDB and S3 traffic stays on the AWS network through gateway endpoints, and Secrets Manager and ECR through interface endpoints."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Lock Lambda to API Gateway."
        }), " A Lambda backend should trust one caller. Its resource-based policy allows ", createVNode(_components.code, {
          children: "apigateway.amazonaws.com"
        }), " to invoke it, scoped to the source ARN of your API."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Private API option."
        }), " If an API must never be on the internet, use a private REST API. Reach it through an interface VPC endpoint and add a resource policy that allows only that endpoint (", createVNode(_components.code, {
          children: "aws:SourceVpce"
        }), ")."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Network ACLs as a backstop."
        }), " Network ACLs on the private subnets allow only the ports you need, in both directions. Security groups still do the fine-grained work."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Use IAM roles, not stored keys."
        }), " Services get database credentials from Secrets Manager using their task or pod role. Nothing outside the VPC can use them, even if the network rules are misconfigured."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Verify it."
        }), " VPC Flow Logs show rejected traffic. A direct request from outside the VPC to a task’s private IP must fail."]
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "open-source-api-gateways-you-can-deploy",
      children: "Open-source API gateways you can deploy"
    }), "\n", createVNode(_components.p, {
      children: "Each of these can run on Docker, Kubernetes or a virtual machine. Check each project’s license and which features are in its free edition before you commit."
    }), "\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n", createVNode(_components.table, {
      children: [createVNode(_components.thead, {
        children: createVNode(_components.tr, {
          children: [createVNode(_components.th, {
            children: "Gateway"
          }), createVNode(_components.th, {
            children: "Built on"
          }), createVNode(_components.th, {
            children: "Strengths"
          }), createVNode(_components.th, {
            children: "Good fit when"
          })]
        })
      }), createVNode(_components.tbody, {
        children: [createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Kong Gateway (open source)"
          }), createVNode(_components.td, {
            children: "NGINX and OpenResty, with Lua plugins"
          }), createVNode(_components.td, {
            children: "Large plugin catalog for auth, rate limiting, logging and Prometheus. Declarative configuration."
          }), createVNode(_components.td, {
            children: ["You want a mature plugin ecosystem. Read the ", createVNode(_components.a, {
              href: "/blog/kong-plugin-engineering/",
              children: "Kong plugin engineering"
            }), " post for extending it."]
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Apache APISIX"
          }), createVNode(_components.td, {
            children: "NGINX and etcd"
          }), createVNode(_components.td, {
            children: "Configuration changes apply without reloads. Many plugins, a dashboard and a Kubernetes ingress controller."
          }), createVNode(_components.td, {
            children: "You need frequent dynamic route changes."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Envoy Proxy"
          }), createVNode(_components.td, {
            children: "C++ proxy with dynamic xDS configuration"
          }), createVNode(_components.td, {
            children: "Very high performance and detailed telemetry. Usually the data plane under Istio, Gloo or Envoy Gateway."
          }), createVNode(_components.td, {
            children: "You run a service mesh or need a high-performance edge. It needs a control plane."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "NGINX (open source)"
          }), createVNode(_components.td, {
            children: "C, event-driven"
          }), createVNode(_components.td, {
            children: "Proven reverse proxy with request limiting, TLS and timeouts. Few built-in auth features, so pair it with an auth proxy such as oauth2-proxy."
          }), createVNode(_components.td, {
            children: "You want a simple, well-known edge proxy."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Traefik Proxy"
          }), createVNode(_components.td, {
            children: "Go"
          }), createVNode(_components.td, {
            children: "Discovers services from Docker, Kubernetes and Consul. Built-in Let’s Encrypt and middlewares for rate limits, retries and forward auth."
          }), createVNode(_components.td, {
            children: "You run containers and want automatic configuration."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "KrakenD"
          }), createVNode(_components.td, {
            children: "Go"
          }), createVNode(_components.td, {
            children: "Stateless and configuration-driven. Fast, with response aggregation."
          }), createVNode(_components.td, {
            children: "You want a lightweight, high-throughput gateway with no database."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Tyk Gateway"
          }), createVNode(_components.td, {
            children: "Go"
          }), createVNode(_components.td, {
            children: "Keys, quotas, rate limits and a mature feature set. Management dashboard is commercial."
          }), createVNode(_components.td, {
            children: "You need API key and quota management in the gateway."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Spring Cloud Gateway"
          }), createVNode(_components.td, {
            children: "Java, Spring WebFlux"
          }), createVNode(_components.td, {
            children: "Route predicates and filters. Redis-backed rate limiter."
          }), createVNode(_components.td, {
            children: "Your services are on Spring Boot."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "YARP (Yet Another Reverse Proxy)"
          }), createVNode(_components.td, {
            children: ".NET"
          }), createVNode(_components.td, {
            children: "Microsoft’s reverse proxy library, configured in code or JSON, hosted in ASP.NET Core"
          }), createVNode(_components.td, {
            children: "Your services are on .NET."
          })]
        })]
      })]
    }), "\n", createVNode(_components.p, {
      children: [createVNode(_components.strong, {
        children: "Quick guide:"
      }), " choose a managed service (APIM or API Gateway) when you want the least operational work. Choose Traefik, APISIX or Kong when you run Kubernetes and want an open-source gateway. Choose Spring Cloud Gateway or YARP when the gateway should follow your application stack. Choose Apigee, on either cloud, when you need a developer portal, monetization or governance across many API teams (see the Azure and AWS sections)."]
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

const url = "src/content/blog/api-gateway.mdx";
const file = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/api-gateway.mdx";
const Content = (props = {}) => MDXContent({
  ...props,
  components: { Fragment: Fragment, ...props.components, },
});
Content[Symbol.for('mdx-component')] = true;
Content[Symbol.for('astro.needsHeadRendering')] = !Boolean(frontmatter.layout);
Content.moduleId = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/api-gateway.mdx";
__astro_tag_component__(Content, 'astro:jsx');

export { Content, Content as default, file, frontmatter, getHeadings, url };
