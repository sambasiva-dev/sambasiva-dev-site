import { l as createVNode, J as Fragment, _ as __astro_tag_component__ } from './astro/server-Cw8o-LKw.js';
import { $ as $$CodeTabs } from './CodeTabs-CTcWMiaN.js';
import 'clsx';

const setupExamples = [
  {
    label: "Java",
    language: "xml",
    code: `<!-- Easiest: start.spring.io, then add "Spring Web" and "Spring for GraphQL".
     Or add these two dependencies to pom.xml. -->
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-web</artifactId>
</dependency>
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-graphql</artifactId>
</dependency>`
  },
  {
    label: "JavaScript",
    language: "bash",
    code: `# Requires Node.js 20 or newer
mkdir bookstore-js
cd bookstore-js
npm init -y
npm install @apollo/server graphql

# Then add "type": "module" to package.json and create server.js`
  },
  {
    label: ".NET",
    language: "bash",
    code: `# Requires the .NET 8 SDK or newer
dotnet new web -n BookStore
cd BookStore
dotnet add package HotChocolate.AspNetCore`
  }
];
const serverExamples = [
  {
    label: "Java",
    language: "java",
    code: `// Save the schema from Step 1 as src/main/resources/graphql/schema.graphqls
// and add this line to application.properties:
//   spring.graphql.graphiql.enabled=true

package com.example.bookstore;

import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.MutationMapping;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.graphql.data.method.annotation.SchemaMapping;
import org.springframework.stereotype.Controller;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Controller
public class BookController {

    public record Author(String id, String name) {}
    public record Book(String id, String title, Integer year, String authorId) {}

    // In-memory data so the example runs without a database.
    private final List<Author> authors = List.of(
            new Author("a1", "Robert C. Martin"),
            new Author("a2", "Joshua Bloch"));

    private final List<Book> books = new ArrayList<>(List.of(
            new Book("b1", "Clean Code", 2008, "a1"),
            new Book("b2", "Effective Java", 2018, "a2")));

    // Resolver for Query.book(id)
    @QueryMapping
    public Optional<Book> book(@Argument String id) {
        return books.stream().filter(b -> b.id().equals(id)).findFirst();
    }

    // Resolver for Query.books(limit)
    @QueryMapping
    public List<Book> books(@Argument Integer limit) {
        int max = (limit == null) ? 10 : limit;
        return books.stream().limit(max).toList();
    }

    // Resolver for Mutation.addBook(...)
    @MutationMapping
    public Book addBook(@Argument String title, @Argument Integer year, @Argument String authorId) {
        Book book = new Book(UUID.randomUUID().toString(), title, year, authorId);
        books.add(book);
        return book;
    }

    // Resolver for Book.author. Runs only when a client asks for the author.
    @SchemaMapping(typeName = "Book", field = "author")
    public Author author(Book book) {
        return authors.stream()
                .filter(a -> a.id().equals(book.authorId()))
                .findFirst()
                .orElseThrow();
    }

    // Resolver for Author.books
    @SchemaMapping(typeName = "Author", field = "books")
    public List<Book> authorBooks(Author author) {
        return books.stream()
                .filter(b -> b.authorId().equals(author.id()))
                .toList();
    }
}`
  },
  {
    label: "JavaScript",
    language: "javascript",
    code: `// server.js
import { ApolloServer } from '@apollo/server';
import { startStandaloneServer } from '@apollo/server/standalone';

// The schema: the same contract as the Java and .NET versions.
const typeDefs = \`#graphql
  type Query {
    book(id: ID!): Book
    books(limit: Int): [Book!]!
  }

  type Mutation {
    addBook(title: String!, year: Int, authorId: ID!): Book!
  }

  type Book {
    id: ID!
    title: String!
    year: Int
    author: Author!
  }

  type Author {
    id: ID!
    name: String!
    books: [Book!]!
  }
\`;

// In-memory data so the example runs without a database.
const authors = [
  { id: 'a1', name: 'Robert C. Martin' },
  { id: 'a2', name: 'Joshua Bloch' },
];

const books = [
  { id: 'b1', title: 'Clean Code', year: 2008, authorId: 'a1' },
  { id: 'b2', title: 'Effective Java', year: 2018, authorId: 'a2' },
];

const resolvers = {
  Query: {
    // Resolver for Query.book
    book: (_, { id }) => books.find((b) => b.id === id),

    // Resolver for Query.books
    books: (_, { limit = 10 }) => books.slice(0, limit),
  },

  Mutation: {
    // Resolver for Mutation.addBook
    addBook: (_, { title, year, authorId }) => {
      const book = { id: crypto.randomUUID(), title, year, authorId };
      books.push(book);
      return book;
    },
  },

  Book: {
    // Resolver for Book.author
    author: (book) => authors.find((a) => a.id === book.authorId),
  },

  Author: {
    // Resolver for Author.books
    books: (author) => books.filter((b) => b.authorId === author.id),
  },
};

const server = new ApolloServer({ typeDefs, resolvers });
const { url } = await startStandaloneServer(server, { listen: { port: 4000 } });
console.log('Server ready at ' + url);`
  },
  {
    label: ".NET",
    language: "csharp",
    code: `// Program.cs
using HotChocolate;
using HotChocolate.Types;

var builder = WebApplication.CreateBuilder(args);

builder.Services
    .AddGraphQLServer()
    .AddQueryType<Query>()
    .AddMutationType<Mutation>()
    .AddTypeExtension<BookResolvers>()
    .AddTypeExtension<AuthorResolvers>();

var app = builder.Build();
app.MapGraphQL(); // GraphQL endpoint at /graphql
app.Run();

// ---- Data models (plain C# records) ----
public record Author(string Id, string Name);
public record Book(string Id, string Title, int? Year, string AuthorId);

// In-memory data so the example runs without a database.
public static class Store
{
    public static readonly List<Author> Authors = new()
    {
        new("a1", "Robert C. Martin"),
        new("a2", "Joshua Bloch"),
    };

    public static readonly List<Book> Books = new()
    {
        new("b1", "Clean Code", 2008, "a1"),
        new("b2", "Effective Java", 2018, "a2"),
    };
}

// ---- Query type: book and books ----
public class Query
{
    public Book? GetBook(string id) => Store.Books.FirstOrDefault(b => b.Id == id);

    public IEnumerable<Book> GetBooks(int? limit) => Store.Books.Take(limit ?? 10);
}

// ---- Mutation type: addBook ----
public class Mutation
{
    public Book AddBook(string title, int? year, string authorId)
    {
        var book = new Book(Guid.NewGuid().ToString(), title, year, authorId);
        Store.Books.Add(book);
        return book;
    }
}

// ---- Extra field on Book: author ----
[ExtendObjectType(typeof(Book))]
public class BookResolvers
{
    public Author GetAuthor([Parent] Book book) =>
        Store.Authors.First(a => a.Id == book.AuthorId);
}

// ---- Extra field on Author: books ----
[ExtendObjectType(typeof(Author))]
public class AuthorResolvers
{
    public IEnumerable<Book> GetBooks([Parent] Author author) =>
        Store.Books.Where(b => b.AuthorId == author.Id);
}`
  }
];
const runExamples = [
  {
    label: "Java",
    language: "bash",
    code: `./mvnw spring-boot:run

# GraphQL endpoint: http://localhost:8080/graphql
# Browser IDE:      http://localhost:8080/graphiql`
  },
  {
    label: "JavaScript",
    language: "bash",
    code: `node server.js

# GraphQL endpoint: http://localhost:4000`
  },
  {
    label: ".NET",
    language: "bash",
    code: `dotnet run

# Check the console for the port, for example http://localhost:5000/graphql
# Open that address in a browser to use the built-in IDE.`
  }
];
const clientExamples = [
  {
    label: "JavaScript",
    language: "javascript",
    code: `// Run in a browser, or in Node.js 18+ as an ES module.
// Calls the JavaScript server on port 4000.
const query = 'query GetBook($id: ID!) { book(id: $id) { title author { name } } }';

const response = await fetch('http://localhost:4000/', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: query, variables: { id: 'b1' } }),
});

const result = await response.json();
if (result.errors) {
  console.error(result.errors);
} else {
  console.log(result.data.book.title + ' by ' + result.data.book.author.name);
}`
  },
  {
    label: "Java",
    language: "java",
    code: `// Calls the Spring Boot server on port 8080.
// Jackson (ObjectMapper) comes with spring-boot-starter-web.
import com.fasterxml.jackson.databind.ObjectMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.Map;

public class GraphQLClient {
    public static void main(String[] args) throws Exception {
        String query = """
            query GetBook($id: ID!) {
              book(id: $id) { title author { name } }
            }
            """;

        String body = new ObjectMapper().writeValueAsString(
                Map.of("query", query, "variables", Map.of("id", "b1")));

        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:8080/graphql"))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build();

        HttpResponse<String> response =
                HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString());

        System.out.println(response.body());
    }
}`
  },
  {
    label: ".NET",
    language: "csharp",
    code: `// Run in a new console project: dotnet new console -n BookClient
// Calls the HotChocolate server. Replace 5000 with the port that dotnet run printed.
using System.Net.Http.Json;

var http = new HttpClient();

var payload = new
{
    query = "query GetBook($id: ID!) { book(id: $id) { title author { name } } }",
    variables = new { id = "b1" }
};

var response = await http.PostAsJsonAsync("http://localhost:5000/graphql", payload);
Console.WriteLine(await response.Content.ReadAsStringAsync());`
  }
];

const frontmatter = {
  "title": "GraphQL Explained Simply: Why It Exists and How to Use It",
  "description": "A beginner-friendly guide to GraphQL: the problems it was created to solve, the core ideas in plain language, and a working server and client you can run in Java Spring Boot, JavaScript, or .NET.",
  "pubDate": "2025-11-22T00:00:00.000Z",
  "tags": ["GraphQL", "API Design", "Java", "Spring Boot", "JavaScript", ".NET", "Beginners"],
  "category": ["Architecture", "API", "GraphQL"],
  "draft": false,
  "featured": false,
  "readingTime": "18 min read"
};
function getHeadings() {
  return [{
    "depth": 2,
    "slug": "overview",
    "text": "Overview"
  }, {
    "depth": 2,
    "slug": "an-analogy-set-menus-and-à-la-carte",
    "text": "An analogy: set menus and à la carte"
  }, {
    "depth": 2,
    "slug": "why-graphql-was-needed",
    "text": "Why GraphQL was needed"
  }, {
    "depth": 3,
    "slug": "problem-1-one-screen-needs-many-requests",
    "text": "Problem 1: one screen needs many requests"
  }, {
    "depth": 3,
    "slug": "problem-2-every-screen-wants-a-different-shape",
    "text": "Problem 2: every screen wants a different shape"
  }, {
    "depth": 3,
    "slug": "problem-3-changes-are-slow-and-risky",
    "text": "Problem 3: changes are slow and risky"
  }, {
    "depth": 3,
    "slug": "problem-4-unclear-contracts",
    "text": "Problem 4: unclear contracts"
  }, {
    "depth": 3,
    "slug": "how-the-two-approaches-compare",
    "text": "How the two approaches compare"
  }, {
    "depth": 3,
    "slug": "the-trade-off",
    "text": "The trade-off"
  }, {
    "depth": 2,
    "slug": "key-terms-in-plain-english",
    "text": "Key terms in plain English"
  }, {
    "depth": 2,
    "slug": "a-small-example-one-book-one-request",
    "text": "A small example: one book, one request"
  }, {
    "depth": 2,
    "slug": "step-1-write-the-schema",
    "text": "Step 1: Write the schema"
  }, {
    "depth": 2,
    "slug": "step-2-build-the-server",
    "text": "Step 2: Build the server"
  }, {
    "depth": 3,
    "slug": "set-up-the-project",
    "text": "Set up the project"
  }, {
    "depth": 3,
    "slug": "write-the-server",
    "text": "Write the server"
  }, {
    "depth": 3,
    "slug": "run-it",
    "text": "Run it"
  }, {
    "depth": 2,
    "slug": "step-3-ask-for-data-from-a-client",
    "text": "Step 3: Ask for data from a client"
  }, {
    "depth": 2,
    "slug": "changing-data-with-mutations",
    "text": "Changing data with mutations"
  }, {
    "depth": 2,
    "slug": "why-teams-choose-graphql",
    "text": "Why teams choose GraphQL"
  }, {
    "depth": 2,
    "slug": "things-to-know-before-you-adopt-it",
    "text": "Things to know before you adopt it"
  }, {
    "depth": 2,
    "slug": "when-to-use-graphql",
    "text": "When to use GraphQL"
  }, {
    "depth": 2,
    "slug": "key-takeaways",
    "text": "Key takeaways"
  }, {
    "depth": 2,
    "slug": "further-reading",
    "text": "Further reading"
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
    children: [createVNode("figure", {
      class: "post-figure post-figure-hero",
      children: [createVNode("img", {
        src: "/blog/graphql-explained-simply/cover.svg",
        alt: "Cover card with three steps: a client sends one query, the server checks it against the schema, and the response comes back in the same shape.",
        width: "1200",
        height: "630"
      }), createVNode("figcaption", {
        children: "One query in, the same shape out."
      })]
    }), "\n", createVNode(_components.h2, {
      id: "overview",
      children: "Overview"
    }), "\n", createVNode(_components.p, {
      children: ["Almost every app gets its data from a server. A web page, a mobile app, or another service sends a request and gets data back. ", createVNode(_components.strong, {
        children: "GraphQL"
      }), " is a way to describe those requests. The client says exactly which data it needs, and the server returns exactly that data and nothing more."]
    }), "\n", createVNode(_components.p, {
      children: "This post covers three things:"
    }), "\n", createVNode(_components.ol, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Why GraphQL was needed"
        }), ", using a realistic screen as the example."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "How it works"
        }), ", in plain language."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "How to build and call it"
        }), " in Java Spring Boot, JavaScript, or .NET. Pick your language once in the tabs, and your choice applies to every code block on the page."]
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "an-analogy-set-menus-and-à-la-carte",
      children: "An analogy: set menus and à la carte"
    }), "\n", createVNode(_components.p, {
      children: "Imagine two ways to order food at a restaurant."
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Set menu (a typical REST API):"
        }), " The restaurant offers fixed combos. You ask for “Combo 3” and get a burger, fries, a drink, and a dessert, even if you only wanted the burger. If the combo doesn’t include what you want, you order a second combo."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "À la carte (GraphQL):"
        }), " You tell the waiter exactly what you want: “One burger, and just the name of the drink.” You get precisely that, in one trip to the kitchen."]
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: "GraphQL is the à la carte option for data."
    }), "\n", createVNode(_components.h2, {
      id: "why-graphql-was-needed",
      children: "Why GraphQL was needed"
    }), "\n", createVNode(_components.p, {
      children: "GraphQL was not invented as a fashionable alternative to REST. It came from a practical problem: applications that show rich, connected data on many kinds of devices were getting slow and hard to change. The story usually told is that Facebook built GraphQL because its mobile news feed needed many REST calls on slow connections. The same problems show up in most growing apps, so let’s look at them one at a time."
    }), "\n", createVNode(_components.h3, {
      id: "problem-1-one-screen-needs-many-requests",
      children: "Problem 1: one screen needs many requests"
    }), "\n", createVNode(_components.p, {
      children: "Take a mobile screen that shows one order: the order’s details, its items, the product for each item, and the reviews for those products. With a typical REST API, the app has to discover the data step by step."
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
                  children: "sequenceDiagram"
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
                  children: "participant App as Mobile app"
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
                  children: "participant API as REST API"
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
                  children: "App->>API: GET /orders/42"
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
                  children: "API-->>App: order (includes item ids)"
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
                  children: "App->>API: GET /orders/42/items"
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
                  children: "API-->>App: items (includes product ids)"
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
                  children: "App->>API: GET /products/p1"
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
                  children: "API-->>App: product 1"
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
                  children: "App->>API: GET /products/p2"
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
                  children: "API-->>App: product 2"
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
                  children: "App->>API: GET /products/p1/reviews"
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
                  children: "API-->>App: reviews"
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
            "data-code": "sequenceDiagram  participant App as Mobile app  participant API as REST API  App->>API: GET /orders/42  API-->>App: order (includes item ids)  App->>API: GET /orders/42/items  API-->>App: items (includes product ids)  App->>API: GET /products/p1  API-->>App: product 1  App->>API: GET /products/p2  API-->>App: product 2  App->>API: GET /products/p1/reviews  API-->>App: reviews",
            children: createVNode(_components.div, {})
          })]
        })]
      })]
    }), "\n", createVNode(_components.p, {
      children: "Each request waits for the one before it, and each one pays the network delay again. On a mobile connection, a delay of 200 ms per request means about one second before the screen is complete, even if the server answers instantly. Developers often try to fix this with extra endpoints, but those endpoints can’t cover every combination of data that every screen needs."
    }), "\n", createVNode(_components.h3, {
      id: "problem-2-every-screen-wants-a-different-shape",
      children: "Problem 2: every screen wants a different shape"
    }), "\n", createVNode(_components.p, {
      children: "The same order looks different on each device:"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: ["The ", createVNode(_components.strong, {
          children: "web page"
        }), " shows full product details, delivery history, and payment status."]
      }), "\n", createVNode(_components.li, {
        children: ["The ", createVNode(_components.strong, {
          children: "mobile app"
        }), " shows only the product names and a total."]
      }), "\n", createVNode(_components.li, {
        children: ["A ", createVNode(_components.strong, {
          children: "smartwatch"
        }), " shows just the order status."]
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: "With REST, a team usually picks one of three options, and each has a cost:"
    }), "\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n", createVNode(_components.table, {
      children: [createVNode(_components.thead, {
        children: createVNode(_components.tr, {
          children: [createVNode(_components.th, {
            children: "Option"
          }), createVNode(_components.th, {
            children: "What happens"
          }), createVNode(_components.th, {
            children: "The cost"
          })]
        })
      }), createVNode(_components.tbody, {
        children: [createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Return everything"
          }), createVNode(_components.td, {
            children: "One big response for every client"
          }), createVNode(_components.td, {
            children: "Slow, heavy responses, and most fields go unused"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Build an endpoint per screen"
          }), createVNode(_components.td, {
            children: [createVNode(_components.code, {
              children: "/orders/42/mobile-summary"
            }), ", ", createVNode(_components.code, {
              children: "/orders/42/watch-status"
            })]
          }), createVNode(_components.td, {
            children: "Endpoints multiply, and each one needs its own tests and documentation"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Add query parameters"
          }), createVNode(_components.td, {
            children: createVNode(_components.code, {
              children: "/orders/42?fields=title,total"
            })
          }), createVNode(_components.td, {
            children: "You end up inventing a small, unofficial query language"
          })]
        })]
      })]
    }), "\n", createVNode(_components.p, {
      children: "GraphQL takes the third option and makes it a standard. Clients say what they need, using one language, and the server checks the request against a published schema."
    }), "\n", createVNode(_components.h3, {
      id: "problem-3-changes-are-slow-and-risky",
      children: "Problem 3: changes are slow and risky"
    }), "\n", createVNode(_components.p, {
      children: ["When a REST response changes, teams often create a new version, such as ", createVNode(_components.code, {
        children: "/v2/orders"
      }), ", and keep the old one running for years. Frontend teams also wait for backend teams to add endpoints before they can ship a new screen."]
    }), "\n", createVNode(_components.p, {
      children: "GraphQL handles change differently:"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Add fields without breaking anyone."
        }), " Clients only receive the fields they ask for, so a new field doesn’t change what older apps get."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Deprecate instead of deleting."
        }), " A field can be marked as deprecated while old clients move over. The server can also see which fields are still in use."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Frontend teams move faster."
        }), " A new screen can often be built from fields that already exist in the schema."]
      }), "\n"]
    }), "\n", createVNode(_components.h3, {
      id: "problem-4-unclear-contracts",
      children: "Problem 4: unclear contracts"
    }), "\n", createVNode(_components.p, {
      children: ["In many REST APIs, the documentation is written separately and drifts out of date. GraphQL puts the contract in the ", createVNode(_components.strong, {
        children: "schema"
      }), ", which is the single source of truth. Tools read the schema to provide autocomplete, validation, and generated client code. A request that uses a field that doesn’t exist fails with a clear error before any business logic runs."]
    }), "\n", createVNode(_components.h3, {
      id: "how-the-two-approaches-compare",
      children: "How the two approaches compare"
    }), "\n", createVNode(_components.p, {
      children: "Here is the order screen, compared side by side:"
    }), "\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n", createVNode(_components.table, {
      children: [createVNode(_components.thead, {
        children: createVNode(_components.tr, {
          children: [createVNode(_components.th, {
            children: "Question"
          }), createVNode(_components.th, {
            children: "Typical REST"
          }), createVNode(_components.th, {
            children: "GraphQL"
          })]
        })
      }), createVNode(_components.tbody, {
        children: [createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Requests needed for the order screen"
          }), createVNode(_components.td, {
            children: "Four or more, and they wait on each other"
          }), createVNode(_components.td, {
            children: "One"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Who decides the response shape?"
          }), createVNode(_components.td, {
            children: "The server, fixed for each endpoint"
          }), createVNode(_components.td, {
            children: "The client, within what the schema allows"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Adding a field for one screen"
          }), createVNode(_components.td, {
            children: "Often a new endpoint or a new version"
          }), createVNode(_components.td, {
            children: "Add it to the schema, and clients opt in"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Documentation"
          }), createVNode(_components.td, {
            children: "Written separately, such as an OpenAPI file"
          }), createVNode(_components.td, {
            children: "Built into the schema"
          })]
        })]
      })]
    }), "\n", createVNode(_components.h3, {
      id: "the-trade-off",
      children: "The trade-off"
    }), "\n", createVNode(_components.p, {
      children: "GraphQL doesn’t make problems disappear. It moves some complexity from the client to the server. The server now has to handle flexible queries efficiently, limit expensive ones, and protect its data. That’s why this post covers those topics later. GraphQL is a strong choice when clients have varied needs. For a simple API with one client, REST is often easier to build and operate."
    }), "\n", createVNode(_components.h2, {
      id: "key-terms-in-plain-english",
      children: "Key terms in plain English"
    }), "\n", createVNode(_components.p, {
      children: "Before the code, here are the words you’ll see."
    }), "\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n", createVNode(_components.table, {
      children: [createVNode(_components.thead, {
        children: createVNode(_components.tr, {
          children: [createVNode(_components.th, {
            children: "Term"
          }), createVNode(_components.th, {
            children: "What it means"
          }), createVNode(_components.th, {
            children: "Restaurant analogy"
          })]
        })
      }), createVNode(_components.tbody, {
        children: [createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: createVNode(_components.strong, {
              children: "Schema"
            })
          }), createVNode(_components.td, {
            children: "The contract. It lists what data exists and what you can ask for."
          }), createVNode(_components.td, {
            children: "The menu"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: createVNode(_components.strong, {
              children: "Type"
            })
          }), createVNode(_components.td, {
            children: ["A kind of thing, such as ", createVNode(_components.code, {
              children: "Book"
            }), " or ", createVNode(_components.code, {
              children: "Author"
            }), "."]
          }), createVNode(_components.td, {
            children: "A category of dishes"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: createVNode(_components.strong, {
              children: "Field"
            })
          }), createVNode(_components.td, {
            children: ["One piece of data on a type, such as ", createVNode(_components.code, {
              children: "title"
            }), "."]
          }), createVNode(_components.td, {
            children: "An ingredient"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: createVNode(_components.strong, {
              children: "Query"
            })
          }), createVNode(_components.td, {
            children: "A request that reads data."
          }), createVNode(_components.td, {
            children: "Ordering food"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: createVNode(_components.strong, {
              children: "Mutation"
            })
          }), createVNode(_components.td, {
            children: "A request that changes data."
          }), createVNode(_components.td, {
            children: "Asking the kitchen to add a new dish to the menu"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: createVNode(_components.strong, {
              children: "Resolver"
            })
          }), createVNode(_components.td, {
            children: "Server code that produces the value for a field."
          }), createVNode(_components.td, {
            children: "The cook who prepares that ingredient"
          })]
        })]
      })]
    }), "\n", createVNode(_components.p, {
      children: "Clients never see how data is stored. They see the schema, and the resolvers do the work behind it."
    }), "\n", createVNode(_components.h2, {
      id: "a-small-example-one-book-one-request",
      children: "A small example: one book, one request"
    }), "\n", createVNode(_components.p, {
      children: "The same idea, in miniature. A page needs a book’s title and its author’s name."
    }), "\n", createVNode(_components.p, {
      children: "With REST, the first call returns more than the page needs, and the author name needs a second call:"
    }), "\n", createVNode(_components.div, {
      class: "expressive-code",
      children: createVNode(_components.figure, {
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
                  children: "GET /books/b1     -> { \"id\": \"b1\", \"title\": \"Clean Code\", \"year\": 2008, \"authorId\": \"a1\","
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
                      "--0": "#e1e4e8",
                      "--1": "#24292e"
                    },
                    children: "                       "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#e1e4e8",
                    "--1": "#24292e"
                  },
                  children: "\"pages\": 464, \"isbn\": \"...\", \"publisher\": \"...\", ... }"
                })]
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
                  children: "GET /authors/a1   -> { \"id\": \"a1\", \"name\": \"Robert C. Martin\", \"bio\": \"...\", ... }"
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
            "data-code": "GET /books/b1     -> { \"id\": \"b1\", \"title\": \"Clean Code\", \"year\": 2008, \"authorId\": \"a1\",                       \"pages\": 464, \"isbn\": \"...\", \"publisher\": \"...\", ... }GET /authors/a1   -> { \"id\": \"a1\", \"name\": \"Robert C. Martin\", \"bio\": \"...\", ... }",
            children: createVNode(_components.div, {})
          })]
        })]
      })
    }), "\n", createVNode(_components.p, {
      children: "With GraphQL, the page asks for exactly what it needs in one request:"
    }), "\n", createVNode(_components.div, {
      class: "expressive-code",
      children: createVNode(_components.figure, {
        class: "frame",
        children: [createVNode(_components.figcaption, {
          class: "header"
        }), createVNode(_components.pre, {
          "data-language": "graphql",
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
                  children: "query"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " {"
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
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "book"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "("
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "id"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ": "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "\"b1\""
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
                  children: "    "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "title"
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
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "author"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " {"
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
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "name"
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
                  children: "}"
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
            "data-code": "query {  book(id: \"b1\") {    title    author {      name    }  }}",
            children: createVNode(_components.div, {})
          })]
        })]
      })
    }), "\n", createVNode(_components.p, {
      children: "The server replies with JSON shaped like the question:"
    }), "\n", createVNode(_components.div, {
      class: "expressive-code",
      children: createVNode(_components.figure, {
        class: "frame",
        children: [createVNode(_components.figcaption, {
          class: "header"
        }), createVNode(_components.pre, {
          "data-language": "json",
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
                  children: "{"
                })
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
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "\"data\""
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ": {"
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
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "\"book\""
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ": {"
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
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "\"title\""
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ": "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "\"Clean Code\""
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
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "\"author\""
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ": { "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "\"name\""
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ": "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "\"Robert C. Martin\""
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " }"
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
                  children: "}"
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
            "data-code": "{  \"data\": {    \"book\": {      \"title\": \"Clean Code\",      \"author\": { \"name\": \"Robert C. Martin\" }    }  }}",
            children: createVNode(_components.div, {})
          })]
        })]
      })
    }), "\n", createVNode(_components.p, {
      children: ["The key idea: ", createVNode(_components.strong, {
        children: "you describe the shape of the data you want, and you get back that same shape."
      })]
    }), "\n", createVNode("figure", {
      class: "post-figure",
      children: [createVNode("img", {
        src: "/blog/graphql-explained-simply/query-shape.svg",
        alt: "Two matching tree diagrams. The query tree has book, with title and author as children, and author has name. The response tree has the same book, title, author and name nodes in the same nesting, filled with values.",
        width: "960",
        height: "480",
        loading: "lazy"
      }), createVNode("figcaption", {
        children: "The response mirrors the nesting of the query."
      })]
    }), "\n", createVNode(_components.h2, {
      id: "step-1-write-the-schema",
      children: "Step 1: Write the schema"
    }), "\n", createVNode(_components.p, {
      children: "The schema is written in GraphQL’s own language. It is the same whichever language runs the server, so it’s the first thing to write."
    }), "\n", createVNode(_components.div, {
      class: "expressive-code",
      children: createVNode(_components.figure, {
        class: "frame",
        children: [createVNode(_components.figcaption, {
          class: "header"
        }), createVNode(_components.pre, {
          "data-language": "graphql",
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
                  children: "type"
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
                  children: "Query"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " {"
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
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "book"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "("
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "id"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ": "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "ID"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "!"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "): "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "Book"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "            # get one book by its id"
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
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "books"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "("
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "limit"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ": "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "Int"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "): ["
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "Book"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "!"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "]"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "!"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "    # list books, optionally limited"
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
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: "\n"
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
                  children: "type"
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
                  children: "Mutation"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " {"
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
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "addBook"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "("
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "title"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ": "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "String"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "!"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ", "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "year"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ": "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "Int"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ", "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "authorId"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ": "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "ID"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "!"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "): "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "Book"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "!"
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
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: "\n"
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
                  children: "type"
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
                  children: "Book"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " {"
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
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "id"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ": "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "ID"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "!"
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
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "title"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ": "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "String"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "!"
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
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "year"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ": "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "Int"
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
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "author"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ": "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "Author"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "!"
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
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: "\n"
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
                  children: "type"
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
                  children: "Author"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " {"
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
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "id"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ": "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "ID"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "!"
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
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "name"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ": "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "String"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "!"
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
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "books"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ": ["
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "Book"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "!"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "]"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "!"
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
            "data-code": "type Query {  book(id: ID!): Book            # get one book by its id  books(limit: Int): [Book!]!    # list books, optionally limited}type Mutation {  addBook(title: String!, year: Int, authorId: ID!): Book!}type Book {  id: ID!  title: String!  year: Int  author: Author!}type Author {  id: ID!  name: String!  books: [Book!]!}",
            children: createVNode(_components.div, {})
          })]
        })]
      })
    }), "\n", createVNode(_components.p, {
      children: "Reading the symbols:"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.code, {
          children: "Int"
        }), ", ", createVNode(_components.code, {
          children: "String"
        }), ", and ", createVNode(_components.code, {
          children: "ID"
        }), " are built-in scalar types, which are the simple values."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.code, {
          children: "!"
        }), " means the value is required. A ", createVNode(_components.code, {
          children: "String!"
        }), " must always have a value."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.code, {
          children: "[Book!]!"
        }), " means a required list whose items are all required books."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.code, {
          children: "Query"
        }), " and ", createVNode(_components.code, {
          children: "Mutation"
        }), " are the two entry points: reads and writes."]
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: ["Clients can also ask the server what it supports. This is called ", createVNode(_components.strong, {
        children: "introspection"
      }), ", and it’s how tools such as GraphiQL show autocomplete and documentation."]
    }), "\n", createVNode(_components.h2, {
      id: "step-2-build-the-server",
      children: "Step 2: Build the server"
    }), "\n", createVNode(_components.p, {
      children: "Each framework follows the same pattern: you write one function, a resolver, for each field that needs data. The details differ:"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Java (Spring for GraphQL)"
        }), " uses a schema file and annotated controller methods."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "JavaScript (Apollo Server)"
        }), " uses the schema as a string and an object of resolver functions."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: ".NET (HotChocolate)"
        }), " is code-first. You write C# classes, and the schema is generated from them."]
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: "Choose your language in the tabs below. Each step has its own tabs, and your choice carries through the post."
    }), "\n", createVNode(_components.h3, {
      id: "set-up-the-project",
      children: "Set up the project"
    }), "\n", createVNode($$CodeTabs, {
      examples: setupExamples,
      syncKey: "graphql-language"
    }), "\n", createVNode(_components.h3, {
      id: "write-the-server",
      children: "Write the server"
    }), "\n", createVNode(_components.p, {
      children: "The Java and JavaScript versions write the schema by hand. The .NET version generates it. All three expose the same API."
    }), "\n", createVNode($$CodeTabs, {
      examples: serverExamples,
      syncKey: "graphql-language"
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
                  children: "C[\"Client<br/>(web, mobile, or service)\"] -->|\"one POST to /graphql<br/>containing a query\"| S[\"GraphQL server\"]"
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
                  children: "S --> R1[\"resolver: book\"]"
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
                  children: "S --> R2[\"resolver: author\"]"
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
                  children: "R1 --> DB[(\"Data store\")]"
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
                  children: "R2 --> DB"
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
                  children: "S -->|\"JSON shaped like the query\"| C"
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
            "data-code": "flowchart LR  C[\"Client<br/>(web, mobile, or service)\"] -->|\"one POST to /graphql<br/>containing a query\"| S[\"GraphQL server\"]  S --> R1[\"resolver: book\"]  S --> R2[\"resolver: author\"]  R1 --> DB[(\"Data store\")]  R2 --> DB  S -->|\"JSON shaped like the query\"| C",
            children: createVNode(_components.div, {})
          })]
        })]
      })
    }), "\n", createVNode(_components.h3, {
      id: "run-it",
      children: "Run it"
    }), "\n", createVNode($$CodeTabs, {
      examples: runExamples,
      syncKey: "graphql-language"
    }), "\n", createVNode(_components.h2, {
      id: "step-3-ask-for-data-from-a-client",
      children: "Step 3: Ask for data from a client"
    }), "\n", createVNode(_components.p, {
      children: ["Any HTTP client can call a GraphQL server. A GraphQL request is a ", createVNode(_components.strong, {
        children: "POST"
      }), " to one endpoint, with a JSON body that contains a ", createVNode(_components.code, {
        children: "query"
      }), " string. Here is a quick test with ", createVNode(_components.code, {
        children: "curl"
      }), " against the Java server on port 8080. It works the same way for every server in this post, so you can use it to check any of them:"]
    }), "\n", createVNode(_components.div, {
      class: "expressive-code",
      children: createVNode(_components.figure, {
        class: "frame is-terminal",
        children: [createVNode(_components.figcaption, {
          class: "header",
          children: [createVNode(_components.span, {
            class: "title"
          }), createVNode(_components.span, {
            class: "sr-only",
            children: "Terminal window"
          })]
        }), createVNode(_components.pre, {
          "data-language": "bash",
          children: createVNode(_components.code, {
            children: [createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "curl"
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
                  children: "-X"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "POST"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "http://localhost:8080/graphql"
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
                  children: "\\"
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
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-H"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "\"Content-Type: application/json\""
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
                  children: "\\"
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
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-d"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "'{\"query\":\"{ books(limit: 2) { title author { name } } }\"}'"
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
            "data-code": "curl -X POST http://localhost:8080/graphql \\  -H \"Content-Type: application/json\" \\  -d '{\"query\":\"{ books(limit: 2) { title author { name } } }\"}'",
            children: createVNode(_components.div, {})
          })]
        })]
      })
    }), "\n", createVNode(_components.p, {
      children: "Response:"
    }), "\n", createVNode(_components.div, {
      class: "expressive-code",
      children: createVNode(_components.figure, {
        class: "frame",
        children: [createVNode(_components.figcaption, {
          class: "header"
        }), createVNode(_components.pre, {
          "data-language": "json",
          children: createVNode(_components.code, {
            children: createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "{"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "\"data\""
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ":{"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "\"books\""
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ":[{"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "\"title\""
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ":"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "\"Clean Code\""
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ","
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "\"author\""
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ":{"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "\"name\""
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ":"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "\"Robert C. Martin\""
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "}},{"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "\"title\""
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ":"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "\"Effective Java\""
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ","
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "\"author\""
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ":{"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "\"name\""
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ":"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "\"Joshua Bloch\""
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "}}]}}"
                })]
              })
            })
          })
        }), createVNode(_components.div, {
          class: "copy",
          children: [createVNode(_components.div, {
            "aria-live": "polite"
          }), createVNode(_components.button, {
            title: "Copy to clipboard",
            "data-copied": "Copied!",
            "data-code": "{\"data\":{\"books\":[{\"title\":\"Clean Code\",\"author\":{\"name\":\"Robert C. Martin\"}},{\"title\":\"Effective Java\",\"author\":{\"name\":\"Joshua Bloch\"}}]}}",
            children: createVNode(_components.div, {})
          })]
        })]
      })
    }), "\n", createVNode(_components.p, {
      children: "Now the same call written in your language. The client sends the query with a variable for the book id, so you don’t build the query string by hand:"
    }), "\n", createVNode($$CodeTabs, {
      examples: clientExamples,
      syncKey: "graphql-language"
    }), "\n", createVNode(_components.h2, {
      id: "changing-data-with-mutations",
      children: "Changing data with mutations"
    }), "\n", createVNode(_components.p, {
      children: ["To change data, send a ", createVNode(_components.strong, {
        children: "mutation"
      }), ". Its structure is the same as a query, and it can also ask for fields in the response. Use the client code above and swap in this query:"]
    }), "\n", createVNode(_components.div, {
      class: "expressive-code",
      children: createVNode(_components.figure, {
        class: "frame",
        children: [createVNode(_components.figcaption, {
          class: "header"
        }), createVNode(_components.pre, {
          "data-language": "graphql",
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
                  children: "mutation"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " {"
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
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "addBook"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "("
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "title"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ": "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "\"Agile Software Development\""
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ", "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "year"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ": "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "2002"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ", "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "authorId"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ": "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "\"a1\""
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
                  children: "    "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "id"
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
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "title"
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
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "author"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " {"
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
                    "--0": "#FFAB70",
                    "--1": "#AE4B07"
                  },
                  children: "name"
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
                  children: "}"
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
            "data-code": "mutation {  addBook(title: \"Agile Software Development\", year: 2002, authorId: \"a1\") {    id    title    author {      name    }  }}",
            children: createVNode(_components.div, {})
          })]
        })]
      })
    }), "\n", createVNode(_components.p, {
      children: "The server runs the change and returns the new book in the shape you asked for. The client can update its screen without a second request."
    }), "\n", createVNode(_components.h2, {
      id: "why-teams-choose-graphql",
      children: "Why teams choose GraphQL"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Fewer round trips."
        }), " A screen that needs related data can usually get all of it in one request."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Smaller responses."
        }), " Clients receive only the fields they asked for, which helps on slow mobile networks."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "A typed contract."
        }), " The schema checks each request before the server runs it. A misspelled field returns a clear error."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Self-documenting."
        }), " Tools use the schema to offer autocomplete and documentation, so new developers can explore the API."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Easier evolution."
        }), " New fields can be added without breaking clients, and old fields can be deprecated gradually."]
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "things-to-know-before-you-adopt-it",
      children: "Things to know before you adopt it"
    }), "\n", createVNode(_components.p, {
      children: "GraphQL is not automatically better than REST. It trades some simplicity for flexibility."
    }), "\n", createVNode("figure", {
      class: "post-figure",
      children: [createVNode("img", {
        src: "/blog/graphql-explained-simply/n-plus-one.svg",
        alt: "Two rows compare lookups. Without batching, loading 100 books and then one author lookup per book totals 101 lookups. With batching, the author lookups are combined into one, for 2 lookups in total.",
        width: "960",
        height: "480",
        loading: "lazy"
      }), createVNode("figcaption", {
        children: "Batching keeps the lookup count from growing with the list."
      })]
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "The N+1 problem."
        }), " Suppose a query asks for 100 books, and the server loads each book’s author separately. That’s 101 lookups. The fix is ", createVNode(_components.strong, {
          children: "batching"
        }), ", which combines the lookups into one. Use DataLoader in JavaScript, HotChocolate’s DataLoader in .NET, or ", createVNode(_components.code, {
          children: "@BatchMapping"
        }), " in Spring for GraphQL."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Expensive queries."
        }), " A client can ask for deeply nested data, such as an author, then their books, then the authors of those books. Production servers need query depth limits, cost limits, and pagination."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Caching is harder."
        }), " REST ", createVNode(_components.code, {
          children: "GET"
        }), " requests work well with HTTP caches and CDNs. GraphQL usually sends everything as a ", createVNode(_components.code, {
          children: "POST"
        }), " to one URL, so caching typically happens in the client, such as with Apollo Client, or with persisted queries."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Schema design matters."
        }), " Making every field nullable, or exposing database tables directly, makes the API hard to change later."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Limit what’s exposed in production."
        }), " Many teams turn off the browser IDE and introspection on public endpoints."]
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "when-to-use-graphql",
      children: "When to use GraphQL"
    }), "\n", createVNode(_components.p, {
      children: "GraphQL is a good fit when:"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: "Several clients, such as web, mobile, and partners, need different slices of the same data."
      }), "\n", createVNode(_components.li, {
        children: "Screens need data spread across related objects."
      }), "\n", createVNode(_components.li, {
        children: "Frontend teams change their screens often and don’t want to wait for new endpoints."
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: "REST is often the simpler choice when:"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: "The API is small, with one client and basic create, read, update, and delete operations."
      }), "\n", createVNode(_components.li, {
        children: "Responses must be cached heavily at the HTTP level."
      }), "\n", createVNode(_components.li, {
        children: "You are publishing a public API where simple, stable URLs matter most."
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "key-takeaways",
      children: "Key takeaways"
    }), "\n", createVNode(_components.ol, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "GraphQL exists to fix chatty, rigid data access."
        }), " It lets one request fetch connected data in the exact shape the client needs."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "The schema is the contract."
        }), " Queries read data, mutations change it, and resolvers produce each field."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Java, JavaScript, and .NET follow the same model."
        }), " Only the syntax and tooling change."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Plan for batching and query limits."
        }), " Those two issues matter most when you move from a demo to production."]
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "further-reading",
      children: "Further reading"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.a, {
          href: "https://graphql.org/learn/",
          children: "Learn GraphQL"
        }), ": the official introduction"]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.a, {
          href: "https://docs.spring.io/spring-graphql/",
          children: "Spring for GraphQL"
        }), ": the Spring Boot reference"]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.a, {
          href: "https://www.apollographql.com/docs/apollo-server",
          children: "Apollo Server"
        }), ": the JavaScript server used in this post"]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.a, {
          href: "https://chillicream.com/docs/hotchocolate",
          children: "HotChocolate"
        }), ": the .NET GraphQL server used in this post"]
      }), "\n"]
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

const url = "src/content/blog/graphql-explained-simply.mdx";
const file = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/graphql-explained-simply.mdx";
const Content = (props = {}) => MDXContent({
  ...props,
  components: { Fragment: Fragment, ...props.components, },
});
Content[Symbol.for('mdx-component')] = true;
Content[Symbol.for('astro.needsHeadRendering')] = !Boolean(frontmatter.layout);
Content.moduleId = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/graphql-explained-simply.mdx";
__astro_tag_component__(Content, 'astro:jsx');

export { Content, Content as default, file, frontmatter, getHeadings, url };
