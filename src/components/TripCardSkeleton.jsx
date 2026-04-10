import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Dimensions } from 'react-native';
import { colors, shadows } from '../lib/theme';

const SCREEN_WIDTH = Dimensions.get('window').width;

function Bone({ width, height, borderRadius = 8, style }) {
  const translateX = useRef(new Animated.Value(-SCREEN_WIDTH)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(translateX, {
        toValue: SCREEN_WIDTH,
        duration: 1200,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, []);

  return (
    <View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: colors.border,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      <Animated.View
        style={{
          ...StyleSheet.absoluteFillObject,
          transform: [{ translateX }],
        }}
      >
        <View
          style={{
            width: '40%',
            height: '100%',
            backgroundColor: colors.divider,
            borderRadius,
            opacity: 0.6,
          }}
        />
      </Animated.View>
    </View>
  );
}

export default function TripCardSkeleton() {
  return (
    <View style={styles.card}>
      <View style={styles.route}>
        <View style={styles.routeLeft}>
          <View style={styles.dotLine}>
            <Bone width={10} height={10} borderRadius={5} />
            <View style={styles.line} />
            <Bone width={10} height={10} borderRadius={5} />
          </View>
          <View style={styles.cities}>
            <Bone width={100} height={16} />
            <Bone width={80} height={16} />
          </View>
        </View>
        <Bone width={60} height={36} borderRadius={12} />
      </View>

      <View style={styles.divider} />

      <View style={styles.footer}>
        <Bone width={70} height={14} />
        <Bone width={50} height={14} />
        <Bone width={60} height={14} />
      </View>

      <View style={styles.driverRow}>
        <Bone width={28} height={28} borderRadius={14} />
        <Bone width={90} height={14} style={{ marginLeft: 8 }} />
      </View>
    </View>
  );
}

export function TripListSkeleton({ count = 4 }) {
  return (
    <View style={styles.list}>
      {Array.from({ length: count }).map((_, i) => (
        <TripCardSkeleton key={i} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 20, paddingTop: 4, backgroundColor: colors.bg },
  card: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 20,
    marginBottom: 14,
    ...shadows.card,
  },
  route: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  routeLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  dotLine: {
    alignItems: 'center',
    marginRight: 14,
    height: 44,
    justifyContent: 'space-between',
  },
  line: {
    width: 2,
    flex: 1,
    backgroundColor: colors.border,
    marginVertical: 2,
  },
  cities: { justifyContent: 'space-between', height: 44, gap: 12 },
  divider: {
    height: 1,
    backgroundColor: colors.divider,
    marginVertical: 14,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  driverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
});
