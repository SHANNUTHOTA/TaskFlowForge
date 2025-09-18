import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { FileText, Activity, Award, Clock, Play, LogOut } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { type Quiz, type Question, type QuizAttempt } from "@shared/schema";

export default function StudentDashboard() {
  const { user, logoutMutation } = useAuth();
  const { toast } = useToast();
  const [selectedQuiz, setSelectedQuiz] = useState<Quiz | null>(null);
  const [quizQuestions, setQuizQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizStartTime, setQuizStartTime] = useState<Date | null>(null);
  const [isQuizActive, setIsQuizActive] = useState(false);

  const { data: quizzes = [], isLoading: quizzesLoading } = useQuery<Quiz[]>({
    queryKey: ["/api/quizzes"],
  });

  const { data: attempts = [], isLoading: attemptsLoading } = useQuery<(QuizAttempt & { quiz: Quiz })[]>({
    queryKey: ["/api/student/attempts"],
  });

  const startQuizMutation = useMutation({
    mutationFn: async (quizId: string) => {
      const res = await apiRequest("GET", `/api/quizzes/${quizId}`);
      return await res.json();
    },
    onSuccess: (quizData) => {
      setSelectedQuiz(quizData);
      setQuizQuestions(quizData.questions || []);
      setCurrentQuestionIndex(0);
      setAnswers({});
      setQuizStartTime(new Date());
      setIsQuizActive(true);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const submitQuizMutation = useMutation({
    mutationFn: async ({ quizId, score, timeSpent, answers: userAnswers }: {
      quizId: string;
      score: number;
      timeSpent: number;
      answers: Record<string, number>;
    }) => {
      const res = await apiRequest("POST", `/api/quizzes/${quizId}/attempt`, {
        score,
        totalQuestions: quizQuestions.length,
        timeSpent,
        answers: userAnswers,
      });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/student/attempts"] });
      setIsQuizActive(false);
      setSelectedQuiz(null);
      setQuizQuestions([]);
      setAnswers({});
      setQuizStartTime(null);
      toast({ title: "Success", description: "Quiz submitted successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleStartQuiz = (quizId: string) => {
    startQuizMutation.mutate(quizId);
  };

  const handleAnswerChange = (questionId: string, answerIndex: number) => {
    setAnswers(prev => ({ ...prev, [questionId]: answerIndex }));
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < quizQuestions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  const handlePrevQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const handleSubmitQuiz = () => {
    if (!selectedQuiz || !quizStartTime) return;

    const timeSpent = Math.round((new Date().getTime() - quizStartTime.getTime()) / (1000 * 60));
    let score = 0;

    quizQuestions.forEach(question => {
      const userAnswer = answers[question.id];
      if (userAnswer === question.correctAnswer) {
        score++;
      }
    });

    submitQuizMutation.mutate({
      quizId: selectedQuiz.id,
      score,
      timeSpent,
      answers,
    });
  };

  const currentQuestion = quizQuestions[currentQuestionIndex];
  const progress = quizQuestions.length > 0 ? ((currentQuestionIndex + 1) / quizQuestions.length) * 100 : 0;

  const stats = {
    completed: attempts.length,
    averageScore: attempts.length > 0 
      ? Math.round(attempts.reduce((sum, attempt) => sum + (attempt.score / attempt.totalQuestions) * 100, 0) / attempts.length)
      : 0,
    bestScore: attempts.length > 0 
      ? Math.max(...attempts.map(attempt => (attempt.score / attempt.totalQuestions) * 100))
      : 0,
    timeSpent: attempts.reduce((sum, attempt) => sum + attempt.timeSpent, 0),
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-xl font-bold text-primary">EduManage Pro</h1>
              <Badge variant="outline">Student</Badge>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <div className="text-sm font-medium text-foreground" data-testid="text-username">
                  {user?.name}
                </div>
                <div className="text-xs text-muted-foreground">Student</div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => logoutMutation.mutate()}
                data-testid="button-logout"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-foreground mb-2">
            Welcome Back, {user?.name?.split(' ')[0]}!
          </h2>
          <p className="text-muted-foreground">
            Ready to test your knowledge? Choose from the available quizzes below.
          </p>
        </div>

        {/* Progress Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-primary/10 text-primary">
                  <FileText className="h-6 w-6" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-muted-foreground">Completed</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="text-completed-quizzes">
                    {stats.completed}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-accent/10 text-accent">
                  <Activity className="h-6 w-6" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-muted-foreground">Average Score</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="text-average-score">
                    {stats.averageScore}%
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-secondary/10 text-secondary">
                  <Award className="h-6 w-6" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-muted-foreground">Best Score</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="text-best-score">
                    {Math.round(stats.bestScore)}%
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-muted text-muted-foreground">
                  <Clock className="h-6 w-6" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-muted-foreground">Time Spent</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="text-time-spent">
                    {Math.round(stats.timeSpent / 60)}h
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Available Quizzes */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Available Quizzes</CardTitle>
          </CardHeader>
          <CardContent>
            {quizzesLoading ? (
              <div className="text-center py-8">Loading quizzes...</div>
            ) : quizzes.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No quizzes available at the moment.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {quizzes.filter(quiz => quiz.status === "active").map((quiz) => (
                  <Card key={quiz.id} className="hover:shadow-md transition-shadow" data-testid={`card-quiz-${quiz.id}`}>
                    <CardContent className="pt-6">
                      <div className="mb-4">
                        <h4 className="text-lg font-semibold text-foreground mb-2" data-testid={`text-quiz-title-${quiz.id}`}>
                          {quiz.title}
                        </h4>
                        <p className="text-sm text-muted-foreground line-clamp-2" data-testid={`text-quiz-description-${quiz.id}`}>
                          {quiz.description}
                        </p>
                      </div>

                      <div className="flex justify-between text-sm text-muted-foreground mb-4">
                        <span data-testid={`text-quiz-duration-${quiz.id}`}>
                          {quiz.duration} minutes
                        </span>
                        <span>Difficulty: Medium</span>
                      </div>

                      <Button
                        className="w-full"
                        onClick={() => handleStartQuiz(quiz.id)}
                        disabled={startQuizMutation.isPending}
                        data-testid={`button-start-quiz-${quiz.id}`}
                      >
                        <Play className="h-4 w-4 mr-2" />
                        {startQuizMutation.isPending ? "Loading..." : "Start Quiz"}
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Quiz Results */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Quiz Results</CardTitle>
          </CardHeader>
          <CardContent>
            {attemptsLoading ? (
              <div className="text-center py-8">Loading results...</div>
            ) : attempts.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No quiz attempts yet. Start taking quizzes to see your results here.
              </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Quiz</TableHead>
                      <TableHead>Score</TableHead>
                      <TableHead>Time</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {attempts.slice(0, 10).map((attempt) => (
                      <TableRow key={attempt.id} data-testid={`row-attempt-${attempt.id}`}>
                        <TableCell>
                          <div>
                            <div className="font-medium" data-testid={`text-attempt-quiz-${attempt.id}`}>
                              {attempt.quiz.title}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {attempt.totalQuestions} questions
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Badge
                              variant={
                                (attempt.score / attempt.totalQuestions) * 100 >= 70
                                  ? "default"
                                  : "secondary"
                              }
                              data-testid={`badge-score-${attempt.id}`}
                            >
                              {Math.round((attempt.score / attempt.totalQuestions) * 100)}%
                            </Badge>
                            <span className="text-sm text-muted-foreground">
                              {attempt.score}/{attempt.totalQuestions}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground" data-testid={`text-time-${attempt.id}`}>
                          {attempt.timeSpent} min
                        </TableCell>
                        <TableCell className="text-muted-foreground" data-testid={`text-date-${attempt.id}`}>
                          {new Date(attempt.completedAt).toLocaleDateString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quiz Taking Dialog */}
      <Dialog open={isQuizActive} onOpenChange={() => {}}>
        <DialogContent className="max-w-4xl">
          {selectedQuiz && currentQuestion && (
            <>
              <DialogHeader>
                <DialogTitle className="flex justify-between items-center">
                  <span>{selectedQuiz.title}</span>
                  <Badge variant="outline">
                    Question {currentQuestionIndex + 1} of {quizQuestions.length}
                  </Badge>
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-6">
                <Progress value={progress} className="w-full" />

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold" data-testid="text-current-question">
                    {currentQuestion.question}
                  </h3>

                  <RadioGroup
                    value={answers[currentQuestion.id]?.toString() || ""}
                    onValueChange={(value) => handleAnswerChange(currentQuestion.id, parseInt(value))}
                  >
                    {(currentQuestion.options as string[]).map((option, index) => (
                      <div key={index} className="flex items-center space-x-2" data-testid={`option-${index}`}>
                        <RadioGroupItem value={index.toString()} id={`option-${index}`} />
                        <Label htmlFor={`option-${index}`} className="flex-1 cursor-pointer">
                          {option}
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>

                <div className="flex justify-between">
                  <Button
                    variant="outline"
                    onClick={handlePrevQuestion}
                    disabled={currentQuestionIndex === 0}
                    data-testid="button-prev-question"
                  >
                    Previous
                  </Button>

                  <div className="flex space-x-2">
                    {currentQuestionIndex < quizQuestions.length - 1 ? (
                      <Button
                        onClick={handleNextQuestion}
                        data-testid="button-next-question"
                      >
                        Next
                      </Button>
                    ) : (
                      <Button
                        onClick={handleSubmitQuiz}
                        disabled={submitQuizMutation.isPending}
                        data-testid="button-submit-quiz"
                      >
                        {submitQuizMutation.isPending ? "Submitting..." : "Submit Quiz"}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
