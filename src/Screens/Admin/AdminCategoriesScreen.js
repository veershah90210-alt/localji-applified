import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, StatusBar, StyleSheet } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { useBasicContext } from '../../context/basic_context';
import { useAdminContext } from '../../context/admin_context';
import CustomHeader from '../../Component/CustomHeader';
import CustomInput from '../../Component/CustomInput';
import CustomButton from '../../Component/CustomButton';
import LocaljiIcon, { getCategorySvgIconName } from '../../Component/LocaljiIcon';
import colors from '../../Utils/colors';

const CategoryRow = ({ item, t }) => (
  <View style={[styles.catRow, { backgroundColor: t.surface, borderColor: t.border }]}>
    <LocaljiIcon name={getCategorySvgIconName(item.name)} size={22} />
    <Text style={[styles.catName, { color: t.textWhite }]}>{item.name}</Text>
  </View>
);

const AdminCategoriesScreen = props => {
  const { FetchCategories, categories_array, theme } = useBasicContext();
  const { SaveCategory, category_save_loading } = useAdminContext();
  const t = theme || colors;
  const [name, setName] = useState('');

  useFocusEffect(
    useCallback(() => {
      FetchCategories();
    }, []),
  );

  const handleAdd = async () => {
    if (!name.trim()) return;
    const ok = await SaveCategory({ name: name.trim(), icon: 'pricetag-outline' }, props);
    if (ok) {
      setName('');
      FetchCategories();
    }
  };

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar backgroundColor={t.themecolor} barStyle={t.statusBar} />
      <CustomHeader
        title="Categories"
        subtitle="MASTER TAXONOMY"
        onBack={() => props.navigation.goBack()}
      />

      <View style={styles.form}>
        <CustomInput
          label="New Category Name"
          value={name}
          onChangeText={setName}
        />
        <CustomButton
          title="Add Category"
          onPress={handleAdd}
          loading={category_save_loading}
        />
      </View>

      <FlatList
        data={categories_array}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <CategoryRow item={item} t={t} />}
      />
    </LinearGradient>
  );
};

export default AdminCategoriesScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  form: { padding: 16 },
  list: { paddingHorizontal: 16, paddingBottom: 40 },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  catName: { color: colors.white, fontSize: 15, fontWeight: '700' },
});
