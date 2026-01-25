package schema

import (
	"time"

	"entgo.io/ent"
	"entgo.io/ent/schema/edge"
	"entgo.io/ent/schema/field"
)

type Message struct {
	ent.Schema
}

func (Message) Fields() []ent.Field {
	return []ent.Field{
		field.Enum("message_type").Values("text", "image"),
		field.Text("content").NotEmpty(),
		field.Int("sender_id"),
		field.Time("created_at").Default(time.Now),
	}
}

func (Message) Edges() []ent.Edge {
	return []ent.Edge{
		edge.From("sender", User.Type).Ref("messages").Unique().Field("sender_id").Required(),
		edge.From("chat_room", ChatRoom.Type).Ref("messages").Unique().Required(),
	}
}
