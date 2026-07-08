import { WS_URL, API_BASE } from './config';

/**
 * Debug utility for real-time matchmaking issues
 */
export class MatchmakingDebugger {
  
  /**
   * Test all components step by step
   */
  static async runFullDiagnostic(userId: string): Promise<any> {
    const results = {
      timestamp: new Date().toISOString(),
      userId: userId,
      tests: {} as any
    };

    // Test 1: API Connectivity
    results.tests.api_connectivity = await this.testApiConnectivity();
    
    // Test 2: User Authentication
    results.tests.user_auth = await this.testUserAuth();
    
    // Test 3: WebSocket Connection
    results.tests.websocket = await this.testWebSocketConnection();
    
    // Test 4: Real-time API Endpoints
    results.tests.realtime_endpoints = await this.testRealtimeEndpoints(userId);
    
    // Test 5: Traditional Matchmaking (Fallback)
    results.tests.traditional_matchmaking = await this.testTraditionalMatchmaking();

    // Generate recommendations
    results.recommendations = this.generateRecommendations(results.tests);
    return results;
  }

  /**
   * Test 1: Basic API connectivity
   */
  static async testApiConnectivity(): Promise<any> {
    const test = {
      name: 'API Connectivity',
      status: 'running',
      details: {} as any
    };

    try {
      
      const response = await fetch(`${API_BASE}/debug/test-everything`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        test.status = 'success';
        test.details = {
          response_time: 'OK',
          server_status: data.success ? 'Working' : 'Issues detected',
          summary: data.summary || 'No summary available'
        };
      } else {
        test.status = 'failed';
        test.details = {
          error: `HTTP ${response.status}`,
          message: 'API server not responding correctly'
        };
      }
    } catch (error) {
      test.status = 'failed';
      test.details = {
        error: 'Network Error',
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }

    return test;
  }

  /**
   * Test 2: User authentication
   */
  static async testUserAuth(): Promise<any> {
    const test = {
      name: 'User Authentication',
      status: 'running',
      details: {} as any
    };

    try {
      
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      
      const token = await AsyncStorage.getItem('token');
      const userId = await AsyncStorage.getItem('userId');
      const user = await AsyncStorage.getItem('user');

      test.details = {
        has_token: !!token,
        has_userId: !!userId,
        has_user: !!user,
        userId_value: userId
      };

      if (token && userId) {
        test.status = 'success';
        test.details.message = 'Authentication data present';
      } else {
        test.status = 'failed';
        test.details.message = 'Missing authentication data';
      }

    } catch (error) {
      test.status = 'failed';
      test.details = {
        error: 'Storage Error',
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }

    return test;
  }

  /**
   * Test 3: WebSocket connection
   */
  static async testWebSocketConnection(): Promise<any> {
    const test = {
      name: 'WebSocket Connection',
      status: 'running',
      details: {} as any
    };

    return new Promise((resolve) => {
      try {
        
        const wsUrl = `${WS_URL}?protocol=7&client=js&version=8.4.0`;
        test.details.ws_url = wsUrl;

        const ws = new WebSocket(wsUrl);
        const timeout = setTimeout(() => {
          ws.close();
          test.status = 'failed';
          test.details.error = 'Connection timeout';
          test.details.message = 'WebSocket connection timed out after 5 seconds';
          resolve(test);
        }, 5000);

        ws.onopen = () => {
          clearTimeout(timeout);
          test.status = 'success';
          test.details.message = 'WebSocket connected successfully';
          ws.close();
          resolve(test);
        };

        ws.onerror = (error) => {
          clearTimeout(timeout);
          test.status = 'failed';
          test.details.error = 'WebSocket Error';
          test.details.message = 'Failed to connect to WebSocket server';
          resolve(test);
        };

      } catch (error) {
        test.status = 'failed';
        test.details = {
          error: 'WebSocket Setup Error',
          message: error instanceof Error ? error.message : 'Unknown error'
        };
        resolve(test);
      }
    });
  }

  /**
   * Test 4: Real-time API endpoints
   */
  static async testRealtimeEndpoints(userId: string): Promise<any> {
    const test = {
      name: 'Real-time API Endpoints',
      status: 'running',
      details: {} as any
    };

    try {

      // Test join endpoint
      const joinResponse = await fetch(`${API_BASE}/realtime-matchmaking/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          user_id: userId,
          category: 'Programming Languages',
          type: 'technical'
        })
      });

      if (joinResponse.ok) {
        const joinData = await joinResponse.json();
        test.details.join_endpoint = {
          status: 'success',
          response: joinData
        };

        // Test status endpoint
        const statusResponse = await fetch(`${API_BASE}/realtime-matchmaking/status`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            user_id: userId
          })
        });

        if (statusResponse.ok) {
          const statusData = await statusResponse.json();
          test.details.status_endpoint = {
            status: 'success',
            response: statusData
          };

          // Test leave endpoint
          const leaveResponse = await fetch(`${API_BASE}/realtime-matchmaking/leave`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              user_id: userId
            })
          });

          if (leaveResponse.ok) {
            test.status = 'success';
            test.details.leave_endpoint = {
              status: 'success'
            };
            test.details.message = 'All real-time endpoints working';
          } else {
            test.status = 'partial';
            test.details.message = 'Join/Status work, Leave endpoint failed';
          }
        } else {
          test.status = 'partial';
          test.details.message = 'Join works, Status endpoint failed';
        }
      } else {
        test.status = 'failed';
        test.details = {
          error: `HTTP ${joinResponse.status}`,
          message: 'Real-time join endpoint not working'
        };
      }

    } catch (error) {
      test.status = 'failed';
      test.details = {
        error: 'Network Error',
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }

    return test;
  }

  /**
   * Test 5: Traditional matchmaking (fallback)
   */
  static async testTraditionalMatchmaking(): Promise<any> {
    const test = {
      name: 'Traditional Matchmaking (Fallback)',
      status: 'running',
      details: {} as any
    };

    try {

      const response = await fetch(`${API_BASE}/matchmaking/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          category: 'Programming Languages',
          type: 'technical'
        })
      });

      if (response.ok) {
        const data = await response.json();
        test.status = 'success';
        test.details = {
          message: 'Traditional matchmaking working',
          response: data
        };
      } else {
        test.status = 'failed';
        test.details = {
          error: `HTTP ${response.status}`,
          message: 'Traditional matchmaking also failing'
        };
      }

    } catch (error) {
      test.status = 'failed';
      test.details = {
        error: 'Network Error',
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }

    return test;
  }

  /**
   * Generate recommendations based on test results
   */
  static generateRecommendations(tests: any): string[] {
    const recommendations = [];

    if (tests.api_connectivity?.status === 'failed') {
      recommendations.push('🌐 Check internet connection and API server status');
    }

    if (tests.user_auth?.status === 'failed') {
      recommendations.push('🔐 Please login again to refresh authentication');
    }

    if (tests.websocket?.status === 'failed') {
      recommendations.push('🔌 WebSocket server down - using traditional matchmaking');
    }

    if (tests.realtime_endpoints?.status === 'failed') {
      recommendations.push('🚀 Real-time endpoints not working - check server deployment');
    }

    if (tests.traditional_matchmaking?.status === 'success' && tests.realtime_endpoints?.status === 'failed') {
      recommendations.push('✅ Use traditional matchmaking as fallback');
    }

    if (recommendations.length === 0) {
      recommendations.push('✅ All systems working - real-time matchmaking should work');
    }

    return recommendations;
  }

  /**
   * Quick health check
   */
  static async quickHealthCheck(): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE}/debug/test-everything`);
      return response.ok;
    } catch {
      return false;
    }
  }
}

export default MatchmakingDebugger;