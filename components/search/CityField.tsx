import { useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { API_BASE_URL } from '../../api/client';
import { recordCityPick } from '../../utils/popularCities';
import { usePopularCities } from './usePopularCities';

type CityFieldProps = {
  value: string;
  onChangeText: (value: string) => void;
  onSearch: (city: string) => void;
  cities: readonly string[];
  placeholder?: string;
  accessibilityLabel?: string;
};

export default function CityField({
  value,
  onChangeText,
  onSearch,
  cities,
  placeholder = 'np. Słupsk',
  accessibilityLabel = 'Miasto',
}: CityFieldProps) {
  const picking = useRef(false);
  const [open, setOpen] = useState(false);
  const { options, refresh } = usePopularCities();

  const choose = (city: string) => {
    picking.current = true;
    const name = city.trim();
    onChangeText(name);
    onSearch(name);
    recordCityPick(API_BASE_URL, name);
    setOpen(false);
  };

  const show = open && options.length > 0;

  return (
    <View style={styles.wrap}>
      <TextInput
        value={value}
        onChangeText={(next) => {
          onChangeText(next);
          setOpen(true);
          refresh(next, cities);
        }}
        onPressIn={() => {
          setOpen(true);
          refresh(value, cities);
        }}
        onFocus={() => {
          setOpen(true);
          refresh(value, cities);
        }}
        onBlur={() => {
          setTimeout(() => {
            if (picking.current) {
              picking.current = false;
              return;
            }
            setOpen(false);
          }, 200);
        }}
        placeholder={placeholder}
        placeholderTextColor="#3f3a4c"
        accessibilityLabel={accessibilityLabel}
        autoCorrect={false}
        autoCapitalize="words"
        style={styles.input}
      />
      {show ? (
        <View style={styles.menu} accessibilityRole="list" accessibilityLabel="Miasta">
          {options.map((item) => (
            <Pressable
              key={item.city}
              accessibilityRole="button"
              onPressIn={() => choose(item.city)}
              style={styles.option}
            >
              <Text style={styles.optionText}>{item.city}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'relative', zIndex: 40, width: '100%', minWidth: 0 },
  input: {
    fontSize: 16,
    fontWeight: '700',
    color: '#16141f',
    minHeight: 32,
    padding: 0,
  },
  menu: {
    position: 'absolute',
    zIndex: 50,
    top: '100%',
    left: 0,
    right: 0,
    marginTop: 6,
    padding: 6,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e6e1f0',
    borderRadius: 14,
    maxHeight: 240,
    elevation: 8,
  },
  option: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  optionText: { fontWeight: '800', color: '#16141f', fontSize: 16 },
});
