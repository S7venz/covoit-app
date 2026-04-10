import React, { useState, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors } from '../lib/theme';

const API_URL = 'https://geo.api.gouv.fr/communes?nom=';

export default function CityAutocomplete({
  value,
  onChangeText,
  onSelect,
  placeholder,
  icon,
  iconColor,
}) {
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const debounceRef = useRef(null);

  function handleChange(text) {
    onChangeText(text);
    if (onSelect) onSelect(null);

    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (text.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(
          `${API_URL}${encodeURIComponent(
            text,
          )}&fields=nom,codesPostaux,departement,population,centre&boost=population&limit=5`,
        );
        const data = await res.json();
        setSuggestions(data);
        setShowSuggestions(data.length > 0);
      } catch {
        setSuggestions([]);
        setShowSuggestions(false);
      }
    }, 300);
  }

  function handleSelect(city) {
    onChangeText(city.nom);
    if (onSelect) {
      onSelect({
        name: city.nom,
        lat: city.centre?.coordinates?.[1] || null,
        lng: city.centre?.coordinates?.[0] || null,
      });
    }
    setSuggestions([]);
    setShowSuggestions(false);
  }

  return (
    <View style={styles.container}>
      <View style={styles.inputRow}>
        <Icon name={icon || 'location'} size={18} color={iconColor || colors.primary} />
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={handleChange}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          onFocus={() => {
            if (suggestions.length > 0) setShowSuggestions(true);
          }}
        />
        {value.length > 0 && (
          <TouchableOpacity
            onPress={() => {
              onChangeText('');
              if (onSelect) onSelect(null);
              setSuggestions([]);
              setShowSuggestions(false);
            }}
          >
            <Icon name="close-circle" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {showSuggestions && (
        <View style={styles.suggestionsBox}>
          {suggestions.map((city, i) => (
            <TouchableOpacity
              key={city.code || i}
              style={[styles.suggestionItem, i < suggestions.length - 1 && styles.suggestionBorder]}
              onPress={() => handleSelect(city)}
              activeOpacity={0.7}
            >
              <Icon name="location-outline" size={16} color={colors.primary} />
              <View style={styles.suggestionText}>
                <Text style={styles.cityName}>{city.nom}</Text>
                <Text style={styles.cityInfo}>
                  {city.departement?.nom || ''}
                  {city.codesPostaux?.[0] ? ` · ${city.codesPostaux[0]}` : ''}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 12, zIndex: 10 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.primaryGhost,
    borderRadius: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  input: { flex: 1, paddingVertical: 14, fontSize: 16, color: colors.text },
  suggestionsBox: {
    backgroundColor: colors.card,
    borderRadius: 14,
    marginTop: 4,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 5,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  suggestionBorder: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  suggestionText: { flex: 1 },
  cityName: { fontSize: 15, fontWeight: '600', color: colors.text },
  cityInfo: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
});
