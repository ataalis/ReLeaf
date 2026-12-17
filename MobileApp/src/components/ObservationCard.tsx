import { Text, View } from "react-native";
import { Observation } from "@/api/observations";
import { Badge, Card, Icon, formatWhen } from "@/components/ui";
import { colors, radius, space, type } from "@/theme";

// analysisStatus sunucudan geldiği gibi gösterilir; analiz sonucu kesin kimyasal tanım değildir.
export function ObservationCard({ observation }: { observation: Observation }) {
  return (
    <Card style={{ flexDirection: "row", gap: space.md, alignItems: "center" }}>
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: radius.md,
          backgroundColor: colors.notice,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name="alert-circle-outline" size={22} color={colors.observation} />
      </View>
      <View style={{ flex: 1, gap: space.xs }}>
        <Text style={type.heading}>Gözlem #{observation.observationId}</Text>
        <Text style={type.caption}>{formatWhen(observation.capturedAt)}</Text>
      </View>
      <Badge text={observation.analysisStatus} />
    </Card>
  );
}
