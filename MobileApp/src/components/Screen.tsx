import { ReactNode } from "react";
import { Text, View } from "react-native";

type ScreenProps = {
  title: string;
  children?: ReactNode;
};

export function Screen({ title, children }: ScreenProps) {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 12 }}>
      <Text>{title}</Text>
      {children}
    </View>
  );
}
