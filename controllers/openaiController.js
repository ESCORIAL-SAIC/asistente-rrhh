import OpenAI from "openai"

export class OpenAIController {
    constructor(apiKey) {
        this.apiKey
        this.client = new OpenAI({ apiKey: this.apiKey})
    }

    async create(history) {
        const response = await this.client.responses.create({
            model: "gpt-4.1",
            store: false,
            input: history,
            text: {
                format: {
                    type: "text"
                }
            },
            reasoning: {},
            tools: [
                {
                    "type": "function",
                    "name": "obtener_informacion_vacaciones",
                    "description": "Obtiene información sobre vacaciones y tiempo de antigüedad a partir del número de legajo",
                    "parameters": {
                      "type": "object",
                      "required": [
                        "legajo"
                      ],
                      "properties": {
                        "legajo": {
                          "type": "string",
                          "description": "Número de legajo del empleado"
                        }
                      },
                      "additionalProperties": false
                    },
                    "strict": false
                },
                {
                    "type": "function",
                    "name": "validate_identification_number",
                    "description": "Function to validate the user's identification number. This should only be executed once to validate the user before continuing the conversation.",
                    "parameters": {
                        "type": "object",
                        "required": [
                            "legajo"
                        ],
                        "properties": {
                            "legajo": {
                                "type": "string",
                                "description": "The identification number of the user to be validated"
                            }
                        },
                        "additionalProperties": false
                    },
                    "strict": true
                },
                {
                    "type": "function",
                    "name": "get_actual_date",
                    "description": "Function that is executed when the salary payment or deposit date is requested to obtain the current date and calculate the payment date.",
                    "parameters": {
                        "type": "object",
                        "properties": {},
                        "additionalProperties": false,
                        "required": []
                    },
                    "strict": true
                },
                {
                    "type": "file_search",
                    "vector_store_ids": [
                        "vs_6810c514e6c881919faa75393ea83fee"
                    ]
                }
            ]
        });
        return response
    }
}
