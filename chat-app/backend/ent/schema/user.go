package schema

import (
	"time"

	"entgo.io/ent"
	"entgo.io/ent/schema/edge"
	"entgo.io/ent/schema/field"
)

type User struct {
	ent.Schema
}

func (User) Fields() []ent.Field {
	return []ent.Field{
		field.String("email").Unique().NotEmpty(),
		field.String("password").NotEmpty(),
		field.String("name").NotEmpty(),
		field.Enum("gender").Values("male", "female"),
		field.Int("age").Positive(),
		field.Text("profile").Optional(),
		field.String("avatar_url").Optional(),
		field.Time("created_at").Default(time.Now),
	}
}

func (User) Edges() []ent.Edge {
	return []ent.Edge{
		edge.To("chat_rooms", ChatRoom.Type),
		edge.To("messages", Message.Type),
	}
}
