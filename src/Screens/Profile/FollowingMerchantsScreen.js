import React, { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StatusBar, StyleSheet } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBasicContext } from '../../context/basic_context';
import CustomHeader from '../../Component/CustomHeader';
import MerchantCard from '../../Component/MerchantCard';
import Loader from '../../Component/Loader';
import EmptyState from '../../Component/EmptyState';
import colors from '../../Utils/colors';
import { ACCEPT_HEADER, BASE_URL } from '../../Utils/baseUrl';

const FollowingMerchantsScreen = props => {
  const { theme } = useBasicContext();
  const insets = useSafeAreaInsets();
  const t = theme || colors;
  const [merchants, setMerchants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchFollowing = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const res = await axios.get(`${BASE_URL}merchants/following`, {
        headers: {
          Accept: ACCEPT_HEADER,
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.data?.success === 1) {
        setMerchants(res.data.data || []);
      }
    } catch (err) {
      console.log('fetchFollowing error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchFollowing();
    }, [fetchFollowing]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchFollowing();
    setRefreshing(false);
  };

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" barStyle={t.statusBar} />
      <CustomHeader
        title="Followed Businesses"
        subtitle="YOUR FAVORITE STORES"
        onBack={() => props.navigation.goBack()}
      />
      {loading && !refreshing ? (
        <Loader />
      ) : (
        <FlatList
          data={merchants}
          keyExtractor={item => `f-${item.id}`}
          contentContainerStyle={[styles.listContent, { paddingBottom: 32 + insets.bottom }]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[t.gold]}
              tintColor={t.gold}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="storefront-outline"
              title="No Followed Businesses"
              subtitle="Follow local merchants from Explore to see their stores and deals here."
            />
          }
          renderItem={({ item }) => (
            <MerchantCard
              item={item}
              onPress={m =>
                props.navigation.navigate('MerchantProfileScreen', { merchantId: m.id })
              }
            />
          )}
        />
      )}
    </LinearGradient>
  );
};

export default FollowingMerchantsScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: { paddingBottom: 40, flexGrow: 1 },
});
