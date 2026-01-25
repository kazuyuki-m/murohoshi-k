package schema

import (
	"time"

	"entgo.io/ent"
	"entgo.io/ent/schema/edge"
	"entgo.io/ent/schema/field"
)

type ChatRoom struct {
	ent.Schema
}

func (ChatRoom) Fields() []ent.Field {
	return []ent.Field{
		field.Int("user1_id"),
		field.Int("user2_id"),
		field.Time("created_at").Default(time.Now),
	}
}

func (ChatRoom) Edges() []ent.Edge {
	return []ent.Edge{
		edge.From("users", User.Type).Ref("chat_rooms"),
		edge.To("messages", Message.Type),
	}
}
