import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, Text, View } from "react-native";
import { ApiError } from "@/api/client";
import { getEventParticipants, Participant } from "@/api/events";
import { Avatar } from "@/components/Avatar";
import { Bone, RowBones, SkeletonGroup } from "@/components/Skeleton";
import { Badge, Notice } from "@/components/ui";
import { colors, space, type } from "@/theme";

export default function ParticipantsScreen() {
  const { id, createdBy } = useLocalSearchParams<{ id: string; createdBy?: string }>();
  const [people, setPeople] = useState<Participant[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getEventParticipants(Number(id))
      .then(setPeople)
      .catch((caught) => setError(caught instanceof ApiError ? caught.message : "Katılımcılar alınamadı."));
  }, [id]);

  if (error || !people) {
    return (
      <View style={{ padding: space.screen }}>
        {error ? (
          <Notice text={error} tone="error" />
        ) : (
          <SkeletonGroup label="Katılımcılar yükleniyor">
            <Bone width={90} height={13} />
            <RowBones count={8} size={44} />
          </SkeletonGroup>
        )}
      </View>
    );
  }

  return (
    <FlatList
      contentContainerStyle={{ padding: space.screen, paddingBottom: space.xxl }}
      data={people}
      keyExtractor={(person) => String(person.userId)}
      ListHeaderComponent={<Text style={type.caption}>{people.length} katılımcı</Text>}
      renderItem={({ item }) => {
        const name = `${item.name} ${item.surname}`.trim();
        return (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: space.md,
              paddingVertical: space.md,
              borderBottomWidth: 1,
              borderBottomColor: colors.line,
            }}
          >
            <Avatar name={name} image={item.profileImage} size={44} />
            <Text style={[type.body, { flex: 1 }]}>{name}</Text>
            {String(item.userId) === createdBy ? (
              <View>
                <Badge text="Düzenleyen" tone="green" />
              </View>
            ) : null}
          </View>
        );
      }}
    />
  );
}
