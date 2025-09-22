import { Low } from 'lowdb'
import { JSONFile } from 'lowdb/node'

export class ConversationContext {
  constructor(dbFile = 'context.json') {
    const adapter = new JSONFile(dbFile)
    this.db = new Low(adapter, { context: [] })
  }

  async init() {
    await this.db.read()
  }

  async addMessage(user, role, content) {
    await this.db.read()

    let chat = this.db.data.context.find(c => c.user === user)

    const now = new Date().toISOString()

    if (!chat) {
      chat = { user: user, content: [], lastInteraction: now }
      this.db.data.context.push(chat)
    }

    chat.content.push({ role, content })
    chat.lastInteraction = now

    await this.db.write()
  }

  async getContext(user) {
    await this.db.read()
    const chat = this.db.data.context.find(c => c.user === user)
    return chat ? chat.content : []
  }

  async getLastInteraction(user) {
    await this.db.read()
    const chat = this.db.data.context.find(c => c.user === user)
    return chat ? chat.lastInteraction : null
  }

  async getAllContexts() {
    await this.db.read()
    return this.db.data.context
  }

  async clearContext(user) {
    await this.db.read()
    this.db.data.context = this.db.data.context.filter(c => c.user !== user)
    await this.db.write()
  }

  async clearAll() {
    await this.db.read()
    this.db.data.context = []
    await this.db.write()
  }
}
