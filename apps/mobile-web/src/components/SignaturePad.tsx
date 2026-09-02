import React, { useMemo, useRef, useState } from "react";
import { PanResponder, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { captureRef } from "react-native-view-shot";
import { Button, spacing, useTheme } from "@crm-antena1/ui";

interface SignaturePadProps {
  onSave: (localUri: string) => void;
}

const HEIGHT = 180;

export function SignaturePad({ onSave }: SignaturePadProps) {
  const { colors } = useTheme();
  const [paths, setPaths] = useState<string[]>([]);
  const viewRef = useRef<View>(null);
  const [saving, setSaving] = useState(false);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (event) => {
          const { locationX, locationY } = event.nativeEvent;
          setPaths((prev) => [...prev, `M${locationX.toFixed(1)},${locationY.toFixed(1)}`]);
        },
        onPanResponderMove: (event) => {
          const { locationX, locationY } = event.nativeEvent;
          setPaths((prev) => {
            const next = [...prev];
            next[next.length - 1] = `${next[next.length - 1]} L${locationX.toFixed(1)},${locationY.toFixed(1)}`;
            return next;
          });
        },
      }),
    [],
  );

  function clear() {
    setPaths([]);
  }

  async function handleSave() {
    if (paths.length === 0) return;
    setSaving(true);
    try {
      const uri = await captureRef(viewRef, { format: "png", quality: 0.9 });
      onSave(uri);
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={{ gap: spacing.sm }}>
      <View
        ref={viewRef}
        collapsable={false}
        {...panResponder.panHandlers}
        style={{
          height: HEIGHT,
          borderRadius: 8,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: "#FFFFFF",
        }}
      >
        <Svg width="100%" height={HEIGHT}>
          {paths.map((d, i) => (
            <Path key={i} d={d} stroke="#0A2A43" strokeWidth={2.5} fill="none" />
          ))}
        </Svg>
      </View>
      <View style={{ flexDirection: "row", gap: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <Button label="Limpar" variant="secondary" onPress={clear} />
        </View>
        <View style={{ flex: 1 }}>
          <Button label="Confirmar assinatura" loading={saving} onPress={handleSave} />
        </View>
      </View>
    </View>
  );
}
