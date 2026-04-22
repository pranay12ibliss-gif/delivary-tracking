// import { StatusBar } from 'expo-status-bar';
// import { StyleSheet, Text, View } from 'react-native';

// export default function App() {
//   return (
//     <View style={styles.container}>
//       <Text>Open up App.js to start working on your app!</Text>
//       <StatusBar style="auto" />
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: '#fff',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
// });


// import { StatusBar } from 'expo-status-bar';
// import { NavigationContainer } from '@react-navigation/native';
// import { createStackNavigator } from '@react-navigation/stack';

// import TrackingScreen from './Trackingscreen'; // ✔ correct path

// const Stack = createStackNavigator();

// export default function App() {
//   return (
//     <NavigationContainer>
//       <Stack.Navigator>
//         <Stack.Screen 
//           name="TrackingScreen" 
//           component={TrackingScreen}   // ✔ correct component
//         />
//       </Stack.Navigator>
//       <StatusBar style="auto" />
//     </NavigationContainer>
//   );
// }

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
 
import TrackingScreen from './src/screens/TrackingScreen';
import PlaceOrderScreen from './src/screens/PlaceOrderScreen';
 
const Stack = createNativeStackNavigator();
 
export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: true,   // TrackingScreen lo custom header undi
        }}
      >
        <Stack.Screen name="PlaceOrder" component={PlaceOrderScreen} />
        <Stack.Screen
          name="Tracking"
          component={TrackingScreen}
        />
           
      </Stack.Navigator>
    </NavigationContainer>
  );
}