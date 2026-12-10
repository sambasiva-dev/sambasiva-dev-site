import { l as createVNode, J as Fragment, _ as __astro_tag_component__ } from './astro/server-Cw8o-LKw.js';
import { $ as $$CodeTabs } from './CodeTabs-CTcWMiaN.js';
import 'clsx';

const frontmatter = {
  "title": "Replacing If-Else Chains with the Strategy Pattern",
  "description": "Long if-else chains that branch on a type make every new case a change to shared code. The Strategy pattern gives each case its own class and selects it through a registry, so new cases can be added without touching the existing ones.",
  "pubDate": "2022-02-10T00:00:00.000Z",
  "tags": ["Design Patterns", "Strategy Pattern", "Java", "Spring Boot", "C#", "JavaScript", "Python", "Go"],
  "category": ["Design Patterns"],
  "draft": false,
  "featured": false,
  "readingTime": "8 min read"
};
function getHeadings() {
  return [{
    "depth": 2,
    "slug": "the-problem-branching-on-product-type",
    "text": "The problem: branching on product type"
  }, {
    "depth": 2,
    "slug": "the-strategy-pattern",
    "text": "The Strategy pattern"
  }, {
    "depth": 2,
    "slug": "implementation",
    "text": "Implementation"
  }, {
    "depth": 3,
    "slug": "notes-by-language",
    "text": "Notes by language"
  }, {
    "depth": 2,
    "slug": "what-the-refactoring-buys-you",
    "text": "What the refactoring buys you"
  }, {
    "depth": 2,
    "slug": "when-not-to-use-it",
    "text": "When not to use it"
  }];
}
const examples = [{
  label: 'Java',
  language: 'java',
  code: `import jakarta.annotation.PostConstruct;

public interface PromotionStrategy {
    ProductType supports();
    BigDecimal discountFor(OrderLine line);
}

@Component
public class ElectronicsPromotion implements PromotionStrategy {

    private static final BigDecimal THRESHOLD = new BigDecimal("100");
    private static final BigDecimal RATE = new BigDecimal("0.10");

    @Override
    public ProductType supports() {
        return ProductType.ELECTRONICS;
    }

    @Override
    public BigDecimal discountFor(OrderLine line) {
        return line.getPrice().compareTo(THRESHOLD) > 0
                ? line.getPrice().multiply(RATE)
                : BigDecimal.ZERO;
    }
}

@Service
public class PromotionEngine {

    private final List<PromotionStrategy> strategyList;
    private final Map<ProductType, PromotionStrategy> strategies = new EnumMap<>(ProductType.class);

    public PromotionEngine(List<PromotionStrategy> strategyList) {
        this.strategyList = strategyList;
    }

    @PostConstruct
    void buildRegistry() {
        for (PromotionStrategy strategy : strategyList) {
            PromotionStrategy existing = strategies.putIfAbsent(strategy.supports(), strategy);
            if (existing != null) {
                throw new IllegalStateException(
                    "Duplicate promotion strategy for " + strategy.supports());
            }
        }
    }

    public BigDecimal discountFor(OrderLine line) {
        PromotionStrategy strategy = strategies.get(line.getProductType());
        return strategy == null ? BigDecimal.ZERO : strategy.discountFor(line);
    }
}`
}, {
  label: 'JavaScript',
  language: 'javascript',
  code: `const electronicsPromotion = {
  productType: "ELECTRONICS",
  discountFor: (line) => (line.price > 100 ? line.price * 0.1 : 0),
};

const groceryPromotion = {
  productType: "GROCERY",
  discountFor: (line) => (line.packaged ? line.price * 0.05 : 0),
};

class PromotionEngine {
  #strategies;

  constructor(strategies) {
    this.#strategies = new Map();
    for (const strategy of strategies) {
      if (this.#strategies.has(strategy.productType)) {
        throw new Error(\`Duplicate promotion strategy for \${strategy.productType}\`);
      }
      this.#strategies.set(strategy.productType, strategy);
    }
  }

  discountFor(line) {
    const strategy = this.#strategies.get(line.productType);
    return strategy ? strategy.discountFor(line) : 0;
  }
}

const engine = new PromotionEngine([electronicsPromotion, groceryPromotion]);`
}, {
  label: 'Go',
  language: 'go',
  code: `package promotion

import "fmt"

type PromotionStrategy interface {
    Type() string
    DiscountFor(line OrderLine) float64
}

type ElectronicsPromotion struct{}

func (ElectronicsPromotion) Type() string { return "ELECTRONICS" }

func (ElectronicsPromotion) DiscountFor(line OrderLine) float64 {
    if line.Price > 100 {
        return line.Price * 0.10
    }
    return 0
}

type PromotionEngine struct {
    strategies map[string]PromotionStrategy
}

func NewPromotionEngine(strategies ...PromotionStrategy) (*PromotionEngine, error) {
    m := make(map[string]PromotionStrategy, len(strategies))
    for _, s := range strategies {
        if _, exists := m[s.Type()]; exists {
            return nil, fmt.Errorf("duplicate promotion strategy for %s", s.Type())
        }
        m[s.Type()] = s
    }
    return &PromotionEngine{strategies: m}, nil
}

func (e *PromotionEngine) DiscountFor(line OrderLine) float64 {
    s, ok := e.strategies[line.ProductType]
    if !ok {
        return 0
    }
    return s.DiscountFor(line)
}`
}, {
  label: '.NET',
  language: 'csharp',
  code: `public interface IPromotionStrategy
{
    ProductType ProductType { get; }
    decimal DiscountFor(OrderLine line);
}

public class ElectronicsPromotion : IPromotionStrategy
{
    public ProductType ProductType => ProductType.Electronics;

    public decimal DiscountFor(OrderLine line) =>
        line.Price > 100m ? line.Price * 0.10m : 0m;
}

public class PromotionEngine
{
    private readonly IReadOnlyDictionary<ProductType, IPromotionStrategy> _strategies;

    public PromotionEngine(IEnumerable<IPromotionStrategy> strategies)
    {
        // ToDictionary throws ArgumentException on duplicate keys
        _strategies = strategies.ToDictionary(s => s.ProductType);
    }

    public decimal DiscountFor(OrderLine line) =>
        _strategies.TryGetValue(line.ProductType, out var strategy)
            ? strategy.DiscountFor(line)
            : 0m;
}

// Program.cs
builder.Services.AddSingleton<IPromotionStrategy, ElectronicsPromotion>();
builder.Services.AddSingleton<IPromotionStrategy, GroceryPromotion>();
builder.Services.AddSingleton<IPromotionStrategy, ClothingPromotion>();
builder.Services.AddSingleton<PromotionEngine>();`
}, {
  label: 'Python',
  language: 'python',
  code: `from decimal import Decimal
from typing import Iterable, Protocol


class PromotionStrategy(Protocol):
    product_type: str

    def discount_for(self, line: "OrderLine") -> Decimal: ...


class ElectronicsPromotion:
    product_type = "ELECTRONICS"

    def discount_for(self, line):
        return line.price * Decimal("0.10") if line.price > 100 else Decimal("0")


class PromotionEngine:
    def __init__(self, strategies: Iterable[PromotionStrategy]):
        self._strategies: dict[str, PromotionStrategy] = {}
        for strategy in strategies:
            if strategy.product_type in self._strategies:
                raise ValueError(f"Duplicate promotion strategy for {strategy.product_type}")
            self._strategies[strategy.product_type] = strategy

    def discount_for(self, line) -> Decimal:
        strategy = self._strategies.get(line.product_type)
        return strategy.discount_for(line) if strategy else Decimal("0")


engine = PromotionEngine([ElectronicsPromotion(), GroceryPromotion()])`
}];
function _createMdxContent(props) {
  const _components = {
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
    children: [createVNode("figure", {
      class: "post-figure post-figure-hero",
      children: [createVNode("img", {
        src: "/blog/strategy-pattern-replace-if-else/cover.svg",
        alt: "An order line is looked up in a registry that maps each product type to its own strategy class.",
        width: "1200",
        height: "630"
      }), createVNode("figcaption", {
        children: "A registry picks one strategy class per product type."
      })]
    }), "\n", createVNode(_components.p, {
      children: ["Most codebases have a method that starts small and grows with every new business rule. A promotion engine is a typical example. First it handles electronics, then groceries, then clothing, and each product type adds another branch. Eventually the method is a long ", createVNode(_components.code, {
        children: "if...else"
      }), " chain that everyone is afraid to touch."]
    }), "\n", createVNode(_components.p, {
      children: "The Strategy pattern gives each rule its own class and selects the right one at runtime. This post walks through the refactoring and shows the same idea in five languages."
    }), "\n", createVNode(_components.h2, {
      id: "the-problem-branching-on-product-type",
      children: "The problem: branching on product type"
    }), "\n", createVNode(_components.p, {
      children: "Suppose each product type has its own discount rule:"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Electronics:"
        }), " 10% off when the price is above 100."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Grocery:"
        }), " no discount on fresh items, 5% off on packaged items."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Clothing:"
        }), " 20% off during the seasonal sale."]
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: "A typical first implementation looks like this:"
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
          "data-language": "java",
          children: createVNode(_components.code, {
            children: [createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "public"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " BigDecimal "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "calculateDiscount"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "(OrderLine line) {"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: "    "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "if"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " (line."
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "getProductType"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "() "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "=="
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " ProductType.ELECTRONICS) {"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: "        "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "if"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " (line."
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "getPrice"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "()."
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "compareTo"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "("
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "new"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "BigDecimal"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "("
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "\"100\""
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ")) "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: ">"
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
                  children: "0"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ") {"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: "            "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "return"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " line."
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "getPrice"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "()."
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "multiply"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "("
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "new"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "BigDecimal"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "("
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "\"0.10\""
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "));"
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
                    children: "        "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "}"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: "        "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "return"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " BigDecimal.ZERO;"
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
                    children: "    "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "} "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "else"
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
                  children: "if"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " (line."
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "getProductType"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "() "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "=="
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " ProductType.GROCERY) {"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: "        "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "if"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " (line."
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "isPackaged"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "()) {"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: "            "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "return"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " line."
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "getPrice"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "()."
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "multiply"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "("
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "new"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "BigDecimal"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "("
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "\"0.05\""
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "));"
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
                    children: "        "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "}"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: "        "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "return"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " BigDecimal.ZERO;"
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
                    children: "    "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "} "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "else"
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
                  children: "if"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " (line."
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "getProductType"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "() "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "=="
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " ProductType.CLOTHING "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "&&"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "seasonalSaleActive"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "()) {"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: "        "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "return"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " line."
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "getPrice"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "()."
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "multiply"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "("
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "new"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "BigDecimal"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "("
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "\"0.20\""
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "));"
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
                    children: "    "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "}"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: "    "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "return"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " BigDecimal.ZERO;"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "}"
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
            "data-code": "public BigDecimal calculateDiscount(OrderLine line) {    if (line.getProductType() == ProductType.ELECTRONICS) {        if (line.getPrice().compareTo(new BigDecimal(\"100\")) > 0) {            return line.getPrice().multiply(new BigDecimal(\"0.10\"));        }        return BigDecimal.ZERO;    } else if (line.getProductType() == ProductType.GROCERY) {        if (line.isPackaged()) {            return line.getPrice().multiply(new BigDecimal(\"0.05\"));        }        return BigDecimal.ZERO;    } else if (line.getProductType() == ProductType.CLOTHING && seasonalSaleActive()) {        return line.getPrice().multiply(new BigDecimal(\"0.20\"));    }    return BigDecimal.ZERO;}",
            children: createVNode(_components.div, {})
          })]
        })]
      })]
    }), "\n", createVNode(_components.p, {
      children: "This code has three problems:"
    }), "\n", createVNode(_components.ol, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "It breaks the Open/Closed Principle."
        }), " Adding a new product type means editing this method, which risks breaking the rules for existing types."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "The rules are hard to test in isolation."
        }), " Every test has to run through the whole chain."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "The logic is tangled."
        }), " Date checks, flags, and pricing rules are mixed together with no clear boundary."]
      }), "\n"]
    }), "\n", createVNode("figure", {
      class: "post-figure",
      children: [createVNode("img", {
        src: "/blog/strategy-pattern-replace-if-else/strategy-before-after.svg",
        alt: "Before: every product type is a branch inside one shared method. After: a registry maps each product type to its own strategy class.",
        width: "960",
        height: "480",
        loading: "lazy"
      }), createVNode("figcaption", {
        children: "Adding a product type adds a class, not a branch in shared code."
      })]
    }), "\n", createVNode(_components.h2, {
      id: "the-strategy-pattern",
      children: "The Strategy pattern"
    }), "\n", createVNode(_components.p, {
      children: "The Strategy pattern has three parts:"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "A strategy interface"
        }), " that describes the behaviour, here “calculate the discount for an order line”."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Concrete strategies"
        }), ", one class per rule."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "A context or registry"
        }), " that picks the right strategy for the input and delegates to it."]
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: ["The registry is the piece that replaces the ", createVNode(_components.code, {
        children: "if...else"
      }), " chain. It is a map where the key is the product type and the value is the strategy for that type. Looking up a rule becomes a single hash lookup, and adding a product type means adding a class, not editing existing code."]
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
                    children: "    "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "Order[OrderLine] --> Engine[PromotionEngine]"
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
                    children: "    "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "Engine -->|lookup by ProductType| Map[(Registry map)]"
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
                    children: "    "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "Map --> E[ElectronicsPromotion]"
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
                    children: "    "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "Map --> G[GroceryPromotion]"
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
                    children: "    "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "Map --> C[ClothingPromotion]"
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
            "data-code": "flowchart LR    Order[OrderLine] --> Engine[PromotionEngine]    Engine -->|lookup by ProductType| Map[(Registry map)]    Map --> E[ElectronicsPromotion]    Map --> G[GroceryPromotion]    Map --> C[ClothingPromotion]",
            children: createVNode(_components.div, {})
          })]
        })]
      })
    }), "\n", createVNode(_components.h2, {
      id: "implementation",
      children: "Implementation"
    }), "\n", createVNode(_components.p, {
      children: "Each tab below contains the same design: a strategy interface, an electronics rule, and an engine that builds the registry once and looks up the right rule by product type."
    }), "\n", "\n", createVNode($$CodeTabs, {
      examples: examples
    }), "\n", createVNode(_components.h3, {
      id: "notes-by-language",
      children: "Notes by language"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Java and Spring Boot."
        }), " Spring injects every ", createVNode(_components.code, {
          children: "PromotionStrategy"
        }), " bean into the ", createVNode(_components.code, {
          children: "List"
        }), " automatically, so new rules are picked up without changing the engine. The constructor only stores the injected strategies. A ", createVNode(_components.code, {
          children: "@PostConstruct"
        }), " method then builds the registry once, after Spring has finished wiring the bean, so the map is ready before the first request. Spring Boot 3 uses ", createVNode(_components.code, {
          children: "jakarta.annotation.PostConstruct"
        }), ", and older versions use ", createVNode(_components.code, {
          children: "javax.annotation.PostConstruct"
        }), ". ", createVNode(_components.code, {
          children: "EnumMap"
        }), " is compact and fast when the keys are an enum."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "JavaScript."
        }), " Strategies can be plain objects or functions. In TypeScript, define an interface for the strategy so the compiler checks that each rule has the right shape."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Go."
        }), " Go has no classes or inheritance, but interfaces and maps fit the pattern well. The constructor is a function that returns the engine and an error for duplicates. In production code, use a decimal library or integer minor units (cents) for money instead of ", createVNode(_components.code, {
          children: "float64"
        }), "."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: ".NET."
        }), " Register each strategy with the dependency injection container, and the engine receives them as ", createVNode(_components.code, {
          children: "IEnumerable<T>"
        }), ". ", createVNode(_components.code, {
          children: "ToDictionary"
        }), " throws on duplicate keys, which gives the same fail-fast behaviour as Java."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Python."
        }), " A ", createVNode(_components.code, {
          children: "Protocol"
        }), " documents the expected shape without a formal interface. Use ", createVNode(_components.code, {
          children: "Decimal"
        }), " for money, not ", createVNode(_components.code, {
          children: "float"
        }), ". Binary floating point cannot represent values like 0.10 exactly, and that error accumulates across an order."]
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: "In every language, duplicate strategies for the same product type are a configuration bug. Failing at startup is much better than silently picking one."
    }), "\n", createVNode(_components.h2, {
      id: "what-the-refactoring-buys-you",
      children: "What the refactoring buys you"
    }), "\n", createVNode(_components.p, {
      children: "Compare the two designs:"
    }), "\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n", createVNode(_components.table, {
      children: [createVNode(_components.thead, {
        children: createVNode(_components.tr, {
          children: [createVNode(_components.th, {
            children: "Concern"
          }), createVNode(_components.th, {
            children: "If-else chain"
          }), createVNode(_components.th, {
            children: "Strategy with registry"
          })]
        })
      }), createVNode(_components.tbody, {
        children: [createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Adding a product type"
          }), createVNode(_components.td, {
            children: "Edit the shared method"
          }), createVNode(_components.td, {
            children: "Add one class, register it"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Testing one rule"
          }), createVNode(_components.td, {
            children: "Run through the whole chain"
          }), createVNode(_components.td, {
            children: "Unit test the strategy directly"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Lookup cost"
          }), createVNode(_components.td, {
            children: "Linear in the number of branches"
          }), createVNode(_components.td, {
            children: "Constant time on average"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Duplicate or missing rules"
          }), createVNode(_components.td, {
            children: "Easy to miss silently"
          }), createVNode(_components.td, {
            children: "Duplicates fail at startup"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Ownership"
          }), createVNode(_components.td, {
            children: "One method, many owners"
          }), createVNode(_components.td, {
            children: "One class per rule"
          })]
        })]
      })]
    }), "\n", createVNode(_components.h2, {
      id: "when-not-to-use-it",
      children: "When not to use it"
    }), "\n", createVNode(_components.p, {
      children: "The pattern adds indirection, so it is not always worth it:"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Two or three stable branches"
        }), " that will never change are clearer as a plain ", createVNode(_components.code, {
          children: "switch"
        }), " or ", createVNode(_components.code, {
          children: "if"
        }), "."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Rules that depend on each other"
        }), " in complex ways may need a different design, such as a rules engine or a chain of responsibility."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Rules that vary at runtime per customer"
        }), " may need a lookup by a composite key, such as product type plus region, rather than product type alone."]
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: "If your method has grown past a handful of branches and each branch is a self-contained rule, the Strategy pattern with a registry is almost always the cleaner choice. The main gain is not the lookup speed. It is that each rule can change, be tested, and be reviewed on its own."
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

const url = "src/content/blog/strategy-pattern-replace-if-else.mdx";
const file = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/strategy-pattern-replace-if-else.mdx";
const Content = (props = {}) => MDXContent({
  ...props,
  components: { Fragment: Fragment, ...props.components, },
});
Content[Symbol.for('mdx-component')] = true;
Content[Symbol.for('astro.needsHeadRendering')] = !Boolean(frontmatter.layout);
Content.moduleId = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/strategy-pattern-replace-if-else.mdx";
__astro_tag_component__(Content, 'astro:jsx');

export { Content, Content as default, examples, file, frontmatter, getHeadings, url };
