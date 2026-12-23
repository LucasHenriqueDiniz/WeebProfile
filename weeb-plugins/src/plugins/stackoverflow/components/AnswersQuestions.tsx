/**
 * AnswersQuestions - Componente para exibir respostas e perguntas do Stack Overflow
 */

import React from "react"
import { FaQuestionCircle, FaReply } from "react-icons/fa"
import { IoStatsChartOutline } from "react-icons/io5"
import { CascadeGroup } from "../../../templates/animations"
import { BigStats } from "../../../templates/Default/BigStats"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalLineWithDots } from "../../../templates/Terminal/TerminalLineWithDots"
import { abbreviateNumber } from "../../../utils/number"
import { formatNumber } from "../../shared/utils/formatting"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import type { StackOverflowConfig } from "../types"

interface AnswersQuestionsProps {
  answers: number
  questions: number
  config: StackOverflowConfig
  style?: "default" | "terminal"
  size?: "half" | "full"
}

export function AnswersQuestions({
  answers,
  questions,
  config,
  style = "default",
  size = "half",
}: AnswersQuestionsProps): React.ReactElement {
  const hideTitle = config.nonEssential?.answers_questions_hide_title || false
  const hideQuestions = config.nonEssential?.answers_questions_hide_questions || false
  const title = config.nonEssential?.answers_questions_title || "Stack Overflow Activity"
  const stats = hideQuestions ? 1 : 2

  return (
    <section id="stackoverflow-answers-questions">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <div className="w-full overflow-hidden flex flex-col gap-3 half:gap-2.5">
            {!hideTitle && <DefaultTitle title={title} icon={<IoStatsChartOutline />} />}
            <BigStats
              items={[
                {
                  value: formatNumber(answers),
                  label: answers === 1 ? "answer" : "answers",
                  icon: <FaReply className="text-green-500" />,
                },
                ...(hideQuestions
                  ? []
                  : [
                      {
                        value: formatNumber(questions),
                        label: questions === 1 ? "question" : "questions",
                        icon: <FaQuestionCircle className="text-blue-500" />,
                      },
                    ]),
              ]}
            />
          </div>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "stackoverflow",
                section: "answers_questions",
                size,
              })}
            />
            <CascadeGroup count={stats}>
              <TerminalLineWithDots title="Answers" value={abbreviateNumber(answers)} />
              {!hideQuestions && <TerminalLineWithDots title="Questions" value={abbreviateNumber(questions)} />}
            </CascadeGroup>
          </>
        }
      />
    </section>
  )
}
