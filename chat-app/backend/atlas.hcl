data "external_schema" "ent" {
  program = [
    "go",
    "run",
    "-mod=mod",
    "entgo.io/ent/cmd/ent",
    "describe",
    "./ent/schema",
  ]
}

env "local" {
  src = data.external_schema.ent.url
  dev = "docker://postgres/15/dev?search_path=public"
  url = "postgres://chatuser:chatpass@localhost:5432/chatdb?sslmode=disable"
  migration {
    dir = "file://migrations"
  }
  format {
    migrate {
      diff = "{{ sql . \"  \" }}"
    }
  }
}
