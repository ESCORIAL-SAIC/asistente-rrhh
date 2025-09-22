import express from 'express'
import dotenv from 'dotenv'
import fs from 'fs/promises'
import { ConversationContext } from './controllers/conversationContextController.js'
import { Functions } from "./utils/functions.js"
import { OpenAIController } from "./controllers/openaiController.js"
import { getCombinedPrompt } from "./utils/prompts.js"

dotenv.config()

const app = express()
app.use(express.json())

const ROLES = {
  SYSTEM: "system",
  USER: "user",
  ASSISTANT: "assistant"
}
const systemPrompt = await fs.readFile("./prompts/system_prompt.txt", "utf-8") 
const combinedPrompts = await getCombinedPrompt("./files")
const SYSTEM_PROMPT = systemPrompt + "\n\n" + combinedPrompts
const { PORT, OPENAI_API_KEY, OPENAI_ADMIN_API_KEY } = process.env

const conversationContext = new ConversationContext()
const openai = new OpenAIController(OPENAI_API_KEY)


/*FROM
{
  "content": {
    "user": "phoneNumber",
    "message": {
      "type": "text",
      "body": "messageText"
    }
  }
}
*/

app.post("/message", async (req, res) => {
    let content = req.body.content
    if (!content)
      return res.status(400).json({ status: 'bad request', message: 'Error en la solicitud.' })
    let message = content.message
    if (message.type !== "text")
      return res.status(400).json({ status: 'bad request', message: 'Solo se admiten mensajes type \'text\'.' })
    let body = message.body
    let user = content.user
    if (body === '' || user === '')
      return res.status(400).json({ status: 'bad request', message: 'El mensaje y el usuario no pueden estar vacíos.' })
    try {
      if (pasaronMasDeDosHoras(user))
        conversationContext.clearContext(user)
      if (body.startsWith("!")) {
        let comando = body.slice(1)
        let commandResponse = await handleCommand(comando, user)
        return res.status(200).json({ status: 'success', message: `Comando ejecutado. ${commandResponse}` })
      }
      const messages = await conversationContext.getContext(user)
      if (messages.length === 0)
        await conversationContext.addMessage(user, ROLES.SYSTEM, SYSTEM_PROMPT)
      await conversationContext.addMessage(user, ROLES.USER, body)
      let history = await conversationContext.getContext(user)
      let openaiResponse = await openai.create(history)
      let funExec = false
      for (const output of openaiResponse.output) {
        if (output.type === "function_call") {
          const args = JSON.parse(output.arguments || "{}")
          let result = await handleFunction(output.name, args)
          await conversationContext.addMessage(user, ROLES.SYSTEM, result)
          funExec = true
        }
      }
      if (funExec) {
        history = await conversationContext.getContext(user)
        openaiResponse = await openai.create(history)
      }
      const response = openaiResponse.output_text
      if (response) 
        await conversationContext.addMessage(user, ROLES.ASSISTANT, response)
      res.status(200).json({ status: 'success', message: response })
    }
    catch (error) {
      console.error(error)
      return res.status(500).json({ status: 'error', message: error.message || 'Error interno del servidor' })
    }
})

app.get("/", async (req, res) => {
  res.send(`<pre>Nothing to see here. Checkout README.md to start.</pre>`)
})

app.listen(PORT, () => {
  console.log(`Server is listening on port: ${PORT}`)
})



async function handleFunction(name, args) {
  switch (name) {
    case "obtener_informacion_vacaciones":
      const dni = await Functions.vacations(args.legajo)
      return dni
    case "validate_identification_number":
      const desc = await Functions.validateUser(args.legajo)
      return desc
    case "get_actual_date":
      const today = await Functions.getActualDate()
      return today
    default:
      return `{ "status": "error", "message": "Funcion '${name}' no reconocida." }`
  }  
}

async function handleCommand(command, user) {
  switch (command) {
    case "clearChat":
      await conversationContext.clearContext(user)
      return 'ContextCleaned'
    case "usageDay":
      const usageDay = await Functions.getApiUsage(OPENAI_ADMIN_API_KEY, "day")
      return usageDay
    case "usageMonth":
      const usageMonth = await Functions.getApiUsage(OPENAI_ADMIN_API_KEY, "month")
      return usageMonth
    default:
      return false
  }
}

async function pasaronMasDeDosHoras(numero) {
  const ultima = await conversationContext.getLastInteraction(numero)
  if (!ultima) return true 
  const ultimaFecha = new Date(ultima)
  const ahora = new Date()
  const diferenciaMs = ahora - ultimaFecha
  const dosHorasMs = 2 * 60 * 60 * 1000
  return diferenciaMs > dosHorasMs
}