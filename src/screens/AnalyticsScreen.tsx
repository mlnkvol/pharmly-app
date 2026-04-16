import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { BarChart, LineChart, PieChart } from 'react-native-chart-kit';
import {
  getAverageMedicinePrices,
  getRatingDistribution,
  getDistrictDistribution,
} from '../services/pharmacyApi';
import { useTranslation } from 'react-i18next';

const screenWidth = Dimensions.get('window').width;

type AvgPriceItem = {
  name: string;
  avg_price: number;
};

type RatingItem = {
  rating: number;
  count: number;
};

type DistrictItem = {
  district: string;
  count: number;
};

export default function AnalyticsScreen() {
  const { t, i18n } = useTranslation();

  const [avgPrices, setAvgPrices] = useState<AvgPriceItem[]>([]);
  const [ratingDistribution, setRatingDistribution] = useState<RatingItem[]>([]);
  const [districtDistribution, setDistrictDistribution] = useState<DistrictItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, []);

  async function loadAnalytics() {
    try {
      setLoading(true);

      const [prices, ratings, districts] = await Promise.all([
        getAverageMedicinePrices(),
        getRatingDistribution(),
        getDistrictDistribution(),
      ]);

      setAvgPrices(prices || []);
      setRatingDistribution(ratings || []);
      setDistrictDistribution(districts || []);
    } catch (error) {
      console.error('loadAnalytics error:', error);
    } finally {
      setLoading(false);
    }
  }

  function translateDistrictName(value: string) {
    const districtMapUkToEn: Record<string, string> = {
      'Шевченківський': 'Shevchenkivskyi',
      'Печерський': 'Pecherskyi',
      'Подільський': 'Podilskyi',
      'Оболонський': 'Obolonskyi',
      'Голосіївський': 'Holosiivskyi',
      'Дарницький': 'Darnytskyi',
      'Деснянський': 'Desnianskyi',
      "Солом'янський": 'Solomianskyi',
      'Святошинський': 'Sviatoshynskyi',
      'Дніпровський': 'Dniprovskyi',
      'Бучанський': 'Buchanskyi',
      'Броварський': 'Brovaryskyi',
      'Невідомий район': t('map.unknownDistrict'),
    };

    const normalized = (value || '').trim();

    if (!normalized) {
      return t('map.unknownDistrict');
    }

    if (i18n.language === 'en') {
      return districtMapUkToEn[normalized] || normalized;
    }

    return normalized;
  }

  const priceChartData = useMemo(
    () => ({
      labels: avgPrices.map((item) =>
        item.name.length > 8 ? item.name.slice(0, 8) + '…' : item.name
      ),
      datasets: [
        {
          data: avgPrices.map((item) => Number(item.avg_price) || 0),
        },
      ],
    }),
    [avgPrices]
  );

  const sortedRatings = useMemo(() => {
    return [...ratingDistribution].sort((a, b) => a.rating - b.rating);
  }, [ratingDistribution]);

  const ratingLineData = useMemo(
    () => ({
      labels: sortedRatings.map((item) => `${item.rating}★`),
      datasets: [
        {
          data: sortedRatings.map((item) => Number(item.count) || 0),
          strokeWidth: 3,
        },
      ],
      legend: [t('analyticsScreen.ratingDistribution')],
    }),
    [sortedRatings, t]
  );

  const pieColors = [
    '#1565C0',
    '#42A5F5',
    '#90CAF9',
    '#FFB300',
    '#FF7043',
    '#66BB6A',
    '#AB47BC',
    '#26C6DA',
  ];

  const districtPieData = useMemo(
    () =>
      districtDistribution.map((item, index) => ({
        name: translateDistrictName(item.district),
        population: item.count,
        color: pieColors[index % pieColors.length],
        legendFontColor: '#546E7A',
        legendFontSize: 12,
      })),
    [districtDistribution, i18n.language]
  );

  if (loading) {
    return (
      <View style={styles.loaderWrap}>
        <ActivityIndicator size="large" color="#1565C0" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <Text style={styles.header}>{t('analyticsScreen.title')}</Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>{t('analyticsScreen.avgMedicinePrices')}</Text>

        {avgPrices.length > 0 ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <BarChart
                data={priceChartData}
                width={Math.max(screenWidth - 32, avgPrices.length * 80)}
                height={260}
                fromZero
                yAxisLabel=""
                yAxisSuffix={` ${t('analyticsScreen.currency')}`}
                showValuesOnTopOfBars
                chartConfig={barChartConfig}
                style={styles.chart}
                verticalLabelRotation={20}
              />
            </ScrollView>

            <View style={styles.infoBox}>
              <Text style={styles.infoText}>
                {t('analyticsScreen.avgMedicineHint')}
              </Text>
            </View>
          </>
        ) : (
          <Text style={styles.emptyText}>{t('common.noData')}</Text>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>{t('analyticsScreen.ratingDistribution')}</Text>

        {sortedRatings.length > 0 ? (
          <>
            <LineChart
              data={ratingLineData}
              width={screenWidth - 32}
              height={250}
              fromZero
              chartConfig={lineChartConfig}
              bezier
              style={styles.chart}
              withDots
              withShadow={false}
              withInnerLines
              withOuterLines={false}
              yAxisLabel=""
              yAxisSuffix=""
            />

            <View style={styles.infoBox}>
              <Text style={styles.infoText}>
                {t('analyticsScreen.ratingHint')}
              </Text>
            </View>
          </>
        ) : (
          <Text style={styles.emptyText}>{t('common.noData')}</Text>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>{t('analyticsScreen.districtDistribution')}</Text>

        {districtPieData.length > 0 ? (
          <>
            <PieChart
              data={districtPieData}
              width={screenWidth - 32}
              height={230}
              chartConfig={pieChartConfig}
              accessor="population"
              backgroundColor="transparent"
              paddingLeft="12"
              absolute
            />

            <View style={styles.infoBox}>
              <Text style={styles.infoText}>
                {t('analyticsScreen.districtHint')}
              </Text>
            </View>
          </>
        ) : (
          <Text style={styles.emptyText}>{t('common.noData')}</Text>
        )}
      </View>
    </ScrollView>
  );
}

const barChartConfig = {
  backgroundGradientFrom: '#1E88E5',
  backgroundGradientTo: '#42A5F5',
  decimalPlaces: 0,
  color: (opacity = 1) => `rgba(255,255,255,${opacity})`,
  labelColor: (opacity = 1) => `rgba(255,255,255,${opacity})`,
  propsForBackgroundLines: {
    strokeDasharray: '',
    stroke: 'rgba(255,255,255,0.15)',
  },
  propsForLabels: {
    fontSize: 11,
  },
  barPercentage: 0.7,
};

const lineChartConfig = {
  backgroundGradientFrom: '#1E88E5',
  backgroundGradientTo: '#42A5F5',
  decimalPlaces: 0,
  color: (opacity = 1) => `rgba(255,255,255,${opacity})`,
  labelColor: (opacity = 1) => `rgba(255,255,255,${opacity})`,
  propsForDots: {
    r: '5',
    strokeWidth: '2',
    stroke: '#ffffff',
  },
  propsForBackgroundLines: {
    strokeDasharray: '',
    stroke: 'rgba(255,255,255,0.15)',
  },
  propsForLabels: {
    fontSize: 11,
  },
};

const pieChartConfig = {
  backgroundGradientFrom: '#FFFFFF',
  backgroundGradientTo: '#FFFFFF',
  decimalPlaces: 0,
  color: (opacity = 1) => `rgba(21,101,192,${opacity})`,
  labelColor: (opacity = 1) => `rgba(84,110,122,${opacity})`,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFF',
    padding: 16,
  },

  contentContainer: {
    paddingBottom: 24,
  },

  loaderWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFF',
  },

  header: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0D47A1',
    marginTop: 48,
    marginBottom: 16,
  },

  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 14,
    marginBottom: 18,
    elevation: 3,
  },

  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1565C0',
    marginBottom: 12,
  },

  chart: {
    borderRadius: 16,
  },

  emptyText: {
    color: '#90A4AE',
    fontSize: 14,
  },

  infoBox: {
    marginTop: 10,
    backgroundColor: '#F1F8FF',
    borderRadius: 10,
    padding: 10,
  },

  infoText: {
    color: '#546E7A',
    fontSize: 13,
    lineHeight: 18,
  },
});