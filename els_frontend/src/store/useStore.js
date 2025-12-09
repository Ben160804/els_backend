import { create } from 'zustand';

// API Configuration
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export const useStore = create((set, get) => ({
  // Session state
  sessionToken: null,
  isConnected: false,
  allowedActions: [],
  indexWhitelist: [],

  // Mode: null (selector), 'builder' (offline), 'connected' (live SIEM)
  mode: null,

  // Chat history
  messages: [],

  // Current query state
  currentDSL: null,
  currentResults: null,
  chartData: null,

  // Context management
  sessionId: null,  // For conversation context
  useContext: true,  // Whether to use context
  contextSummary: null,  // Current context description



  // UI state
  isLoading: false,
  error: null,

  // Actions
  setMode: (mode) => set({ mode, messages: [], sessionId: null, contextSummary: null }),

  toggleContext: () => set((state) => ({ useContext: !state.useContext })),

  clearContext: async () => {
    const { sessionId } = get();
    if (sessionId) {
      try {
        await fetch(`${API_URL}/clear-context?session_id=${sessionId}`, {
          method: 'POST'
        });
        set({ contextSummary: null });
        get().addMessage({
          type: 'system',
          content: '🔄 Context cleared. Starting fresh conversation.'
        });
      } catch (error) {
        console.error('Error clearing context:', error);
      }
    }
  },

  setSession: (token, actions, indices) => set({
    sessionToken: token,
    isConnected: true,
    mode: 'connected',
    allowedActions: actions,
    indexWhitelist: indices,
    error: null
  }),

  disconnect: () => set({
    sessionToken: null,
    isConnected: false,
    mode: 'builder',
    // Keep sessionId and context for conversation continuity
    allowedActions: [],
    indexWhitelist: [],
    currentDSL: null,
    currentResults: null,
    chartData: null
  }),

  addMessage: (message) => set((state) => ({
    messages: [...state.messages, {
      ...message,
      timestamp: new Date().toISOString()
    }]
  })),

  setCurrentQuery: (dsl, results, chartData) => set({
    currentDSL: dsl,
    currentResults: results,
    chartData: chartData
  }),

  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error, isLoading: false }),
  clearError: () => set({ error: null }),

  // Health check for backend
  checkBackendHealth: async () => {
    try {
      console.log('🏥 Checking backend health:', API_URL);
      const response = await fetch(`${API_URL}/health`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('✅ Backend is healthy:', data);
        return true;
      } else {
        console.error('❌ Backend health check failed:', response.status);
        return false;
      }
    } catch (error) {
      console.error('❌ Backend health check error:', error);
      return false;
    }
  },

  // API calls
  connect: async (url, authType, credentials) => {
    set({ isLoading: true, error: null });
    try {
      console.log('='.repeat(60));
      console.log('🔍 [VERBOSE] Frontend connect called');
      console.log('🔍 [VERBOSE] Backend API URL:', API_URL);
      console.log('🔍 [VERBOSE] SIEM URL:', url);
      console.log('🔍 [VERBOSE] Auth Type:', authType);
      console.log('🔍 [VERBOSE] Credentials keys:', Object.keys(credentials));
      console.log('='.repeat(60));
      
      const requestBody = {
        wazuh_url: url,
        auth_type: authType,
        credentials
      };
      
      console.log('🔍 [VERBOSE] Request body:', JSON.stringify(requestBody, null, 2));
      console.log('🔍 [VERBOSE] Sending POST to:', `${API_URL}/connect`);
      
      const response = await fetch(`${API_URL}/connect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
      });
      
      console.log('🔍 [VERBOSE] Response status:', response.status);
      console.log('🔍 [VERBOSE] Response ok:', response.ok);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ [VERBOSE] Response not OK. Status:', response.status);
        console.error('❌ [VERBOSE] Error response body:', errorText);
        
        let error;
        try {
          error = JSON.parse(errorText);
        } catch (e) {
          error = { detail: errorText || 'Connection failed' };
        }
        
        throw new Error(error.detail || 'Connection failed');
      }

      const responseText = await response.text();
      console.log('🔍 [VERBOSE] Response body:', responseText);
      
      const data = JSON.parse(responseText);
      console.log('🔍 [VERBOSE] Parsed response data:', data);
      get().setSession(data.session_token, data.allowed_actions, data.index_whitelist);
      get().addMessage({
        type: 'system',
        content: `Connected to SIEM. Available indices: ${data.index_whitelist.slice(0, 3).join(', ')}${data.index_whitelist.length > 3 ? '...' : ''}`
      });
      set({ isLoading: false });
      return true;
    } catch (error) {
      console.error('❌ Connection error:', error);
      let errorMessage = error.message;
      
      // Handle network errors specifically
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        errorMessage = `Cannot connect to backend server at ${API_URL}. Please check if the backend is running.`;
      }
      
      set({ error: errorMessage, isLoading: false });
      return false;
    }
  },

  sendQuery: async (nlQuery) => {
    const { sessionToken, sessionId, useContext, addMessage, setCurrentQuery, mode } = get();
    set({ isLoading: true, error: null });

    // Debug logging
    console.log('🔍 SendQuery Debug:', {
      query: nlQuery,
      mode: mode,
      sessionToken: sessionToken ? 'EXISTS' : 'NULL',
      sessionId: sessionId,
      useContext: useContext,
      isConnected: get().isConnected
    });

    addMessage({
      type: 'user',
      content: nlQuery
    });

    try {
      const requestBody = { 
        nl_query: nlQuery,
        use_context: useContext
      };
      
      if (sessionToken) {
        requestBody.session_token = sessionToken;
      }
      
      if (sessionId) {
        requestBody.session_id = sessionId;
      }
      
      console.log('📤 Sending request:', requestBody);
      
      const response = await fetch(`${API_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Query failed');
      }

      const data = await response.json();

      console.log('📥 Received response:', data);
      console.log('📊 Chart data received:', data.chart_data);
      console.log('🔗 Context applied:', data.context_applied);

      // Store session ID for future queries
      if (data.session_id) {
        set({ sessionId: data.session_id });
      }

      // Update context summary
      if (data.context_summary) {
        set({ contextSummary: data.context_summary });
      }

      // Handle clarification needed
      if (data.clarification) {
        addMessage({
          type: 'system',
          content: 'Query needs clarification',
          clarification: data.clarification,
          suggestions: data.suggestions || []
        });
        set({ isLoading: false });
        return data;
      }

      // Add context indicator to message if context was applied
      let content = data.human_readable;
      if (data.context_applied && data.context_summary) {
        content = `🔗 ${data.context_summary}\n\n${content}`;
      }

      addMessage({
        type: 'system',
        content: content,
        dsl: data.dsl,
        suggestions: data.suggestions || [],
        estimatedCount: data.estimated_count,
        builderMode: !sessionToken,
        chartData: data.chart_data || null,
        contextApplied: data.context_applied
      });

      setCurrentQuery(data.dsl, null, data.chart_data);
      set({ isLoading: false, chartData: data.chart_data });
      return data;
    } catch (error) {
      addMessage({
        type: 'error',
        content: error.message
      });
      set({ error: error.message, isLoading: false });
      return null;
    }
  },

  fetchSample: async (dsl, limit = 100) => {
    const { sessionToken, addMessage, mode } = get();

    if (mode === 'builder') {
      addMessage({
        type: 'error',
        content: 'Connect to SIEM to fetch data'
      });
      return null;
    }

    set({ isLoading: true, error: null });

    try {
      const response = await fetch(`${API_URL}/fetch-sample`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_token: sessionToken,
          dsl: dsl,
          limit: limit
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Fetch failed');
      }

      const data = await response.json();

      addMessage({
        type: 'system',
        content: `Retrieved ${data.data.length} sample rows (${data.total} total matches)`,
        tableData: data.data,
        total: data.total,
        chartData: data.chart_data || null
      });

      // Update chart data in store if available
      if (data.chart_data) {
        set({ chartData: data.chart_data });
      }

      set({ currentResults: data.data, isLoading: false });
      return data;
    } catch (error) {
      addMessage({
        type: 'error',
        content: error.message
      });
      set({ error: error.message, isLoading: false });
      return null;
    }
  },

  fetchLogs: async (dsl, limit = 1000, fetchMode = 'paginated') => {
    const { sessionToken } = get();

    if (get().mode === 'builder') {
      get().addMessage({
        type: 'error',
        content: 'Connect to SIEM to fetch logs'
      });
      return null;
    }

    set({ isLoading: true, error: null });

    try {
      const response = await fetch(`${API_URL}/fetch-logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_token: sessionToken,
          dsl: dsl,
          limit: limit,
          mode: fetchMode
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Fetch failed');
      }

      const data = await response.json();
      
      if (fetchMode === 'download') {
        // Return CSV data for download
        set({ isLoading: false });
        return data;
      } else {
        // Add paginated data to messages with chart data if available
        get().addMessage({
          type: 'system',
          content: `Retrieved ${data.data.length} logs (${data.total} total matches)`,
          tableData: data.data,
          total: data.total,
          chartData: data.chart_data || null,
          dsl: dsl  // Store DSL for report generation
        });
        
        // If auto-generated report is available, add it as a separate message
        if (data.report) {
          console.log('📊 Auto-generated report received:', data.report);
          get().addMessage({
            type: 'report',
            content: data.report.summary,
            report: data.report
          });
        }
        
        // Update chart data in store if available
        if (data.chart_data) {
          set({ chartData: data.chart_data });
        }
        
        set({ isLoading: false });
        return data;
      }
    } catch (error) {
      get().addMessage({
        type: 'error',
        content: error.message
      });
      set({ error: error.message, isLoading: false });
      return null;
    }
  },



  generateReport: async (dsl, queryContext) => {
    const { sessionToken, addMessage } = get();

    if (get().mode === 'builder') {
      addMessage({
        type: 'error',
        content: 'Connect to SIEM to generate reports'
      });
      return null;
    }

    set({ isLoading: true, error: null });

    try {
      console.log('📊 Generating consolidated report...');
      
      const response = await fetch(`${API_URL}/generate-report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_token: sessionToken,
          dsl: dsl,
          query_context: queryContext
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Report generation failed');
      }

      const data = await response.json();

      console.log('✅ Report generated:', data);

      addMessage({
        type: 'report',
        content: data.summary,
        report: data
      });

      set({ isLoading: false });
      return data;
    } catch (error) {
      console.error('❌ Report generation error:', error);
      addMessage({
        type: 'error',
        content: error.message
      });
      set({ error: error.message, isLoading: false });
      return null;
    }
  }
}));
