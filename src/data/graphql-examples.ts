export interface CodeExample {
  label: string;
  language: string;
  code: string;
}

// Every example is a complete, runnable piece of the same bookstore API.

export const setupExamples: CodeExample[] = [
  {
    label: 'Java',
    language: 'xml',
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
    label: 'JavaScript',
    language: 'bash',
    code: `# Requires Node.js 20 or newer
mkdir bookstore-js
cd bookstore-js
npm init -y
npm install @apollo/server graphql

# Then add "type": "module" to package.json and create server.js`
  },
  {
    label: '.NET',
    language: 'bash',
    code: `# Requires the .NET 8 SDK or newer
dotnet new web -n BookStore
cd BookStore
dotnet add package HotChocolate.AspNetCore`
  }
];

export const serverExamples: CodeExample[] = [
  {
    label: 'Java',
    language: 'java',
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
    label: 'JavaScript',
    language: 'javascript',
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
    label: '.NET',
    language: 'csharp',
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

export const runExamples: CodeExample[] = [
  {
    label: 'Java',
    language: 'bash',
    code: `./mvnw spring-boot:run

# GraphQL endpoint: http://localhost:8080/graphql
# Browser IDE:      http://localhost:8080/graphiql`
  },
  {
    label: 'JavaScript',
    language: 'bash',
    code: `node server.js

# GraphQL endpoint: http://localhost:4000`
  },
  {
    label: '.NET',
    language: 'bash',
    code: `dotnet run

# Check the console for the port, for example http://localhost:5000/graphql
# Open that address in a browser to use the built-in IDE.`
  }
];

export const clientExamples: CodeExample[] = [
  {
    label: 'JavaScript',
    language: 'javascript',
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
    label: 'Java',
    language: 'java',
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
    label: '.NET',
    language: 'csharp',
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
