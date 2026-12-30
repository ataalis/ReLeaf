import { Text, View } from "react-native";
import { Observation, observationStatusLabel, WASTE_AMOUNT_LABEL } from "@/api/observations";
import { Badge, Card, Icon, formatWhen } from "@/components/ui";
import { colors, radius, space, type } from "@/theme";

// Analiz sonucu kesin kimyasal tanım değildir.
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
        <Icon name="alert-circle" size={22} color={colors.observation} />
      </View>
      <View style={{ flex: 1, gap: space.xs }}>
        <Text style={type.heading}>Gözlem #{observation.observationId}</Text>
        <Text style={type.caption}>{formatWhen(observation.capturedAt)}</Text>
        {observation.wasteAmount ? (
          <Text style={type.caption}>Kirlilik: {WASTE_AMOUNT_LABEL[observation.wasteAmount]}</Text>
        ) : null}
      </View>
      <Badge text={observationStatusLabel(observation.analysisStatus)} />
    </Card>
  );
}
