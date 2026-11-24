import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ProfessorHomeScreen from "../screens/professor/ProfessorHomeScreen";
import ProfessorPerfilScreen from "../screens/professor/ProfessorPerfilScreen";
import DesempenhoTurmaScreen from "../screens/professor/DesempenhoTurmaScreen";

const Tab = createBottomTabNavigator();

export default function ProfessorTabs() {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      initialRouteName="ProfessorHome"
      screenOptions={{
        headerShown: false,
        sceneStyle: { paddingTop: insets.top },
        tabBarStyle: {
          height: 58 + insets.bottom,
          paddingBottom: 6 + insets.bottom,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 11 },
      }}
    >
      <Tab.Screen
        name="ProfessorHome"
        component={ProfessorHomeScreen}
        options={{
          tabBarLabel: "Início",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home" size={size} color={color} />
          ),
        }}
      />

      <Tab.Screen
        name="ProfessorDesempenho"
        component={DesempenhoTurmaScreen}
        options={{
          tabBarLabel: "Desempenho",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="stats-chart-outline" size={size} color={color} />
          ),
        }}
      />

      <Tab.Screen
        name="ProfessorPerfil"
        component={ProfessorPerfilScreen}
        options={{
          tabBarLabel: "Perfil",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person-circle-outline" size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}