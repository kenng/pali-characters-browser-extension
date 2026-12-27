import { MsgType } from './logic/constant'

declare const __DEV__: boolean
declare const __APP_VERSION__: string
declare const __APP_UPDATED__: string

declare module '*.vue' {
  const component: any
  export default component
}

export interface IMsg {
  type: string
  char?: string
  action?: string
}
