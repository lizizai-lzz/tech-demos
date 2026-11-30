import { createAgent } from '@ui-sdk/react/agent'

export const agent = createAgent()

declare global {
  interface Window {
    agent: typeof agent
  }
}

if (typeof window !== 'undefined') {
  window.agent = agent
}