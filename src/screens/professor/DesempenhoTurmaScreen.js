import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View, } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { colors } from "../../theme/colors";
import { API_URL } from "../../config/api";
import { useAuth } from "../../context/AuthContext";

function corDaMedia(media) {
  if (media == null) return "#6B7280"; // cinza: sem notas
  return Number(media) < 6 ? "#D9534F" : "#238636";
}

export default function DesempenhoTurmaScreen() {
  const navigation = useNavigation();
  const { auth } = useAuth();

  const [vinculos, setVinculos] = useState([]);
  const [vinculoSelecionado, setVinculoSelecionado] = useState(null);
  const [dados, setDados] = useState(null);
  const [carregandoVinculos, setCarregandoVinculos] = useState(true);
  const [carregandoDesempenho, setCarregandoDesempenho] = useState(false);
  const [erro, setErro] = useState("");

  const lerResposta = async (resposta) => {
    const texto = await resposta.text();

    try {
      return texto ? JSON.parse(texto) : {};
    } catch {
      throw new Error(
        `A API respondeu em formato inesperado (HTTP ${resposta.status}).`,
      );
    }
  };

  const carregarVinculos = useCallback(async () => {
    try {
      setErro("");
      setCarregandoVinculos(true);

      const resposta = await fetch(`${API_URL}/professores/minhas-vinculos`, {
        headers: {
          Authorization: `Bearer ${auth?.token}`,
          "Content-Type": "application/json",
        },
      });

      const respostaJson = await lerResposta(resposta);

      if (!resposta.ok) {
        throw new Error(
          respostaJson.erro || "Não foi possível carregar suas turmas.",
        );
      }

      const lista = Array.isArray(respostaJson)
        ? respostaJson
        : Array.isArray(respostaJson.vinculos)
          ? respostaJson.vinculos
          : [];

      const validos = lista.filter(
        (item) => item.turma_id != null && item.disciplina_id != null,
      );

      setVinculos(validos);

      setVinculoSelecionado((atual) => {
        if (!validos.length) return null;

        const continuaDisponivel = atual && validos.find(
          (item) =>
            Number(item.turma_id) === Number(atual.turma_id) &&
            Number(item.disciplina_id) === Number(atual.disciplina_id),
        );

        return continuaDisponivel || validos[0];
      });
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregandoVinculos(false);
    }
  }, [auth?.token]);

  useFocusEffect(
    useCallback(() => {
      carregarVinculos();
    }, [carregarVinculos]),
  );

  const carregarDesempenho = useCallback(async () => {
    if (!vinculoSelecionado) {
      setDados(null);
      return;
    }

    try {
      setErro("");
      setCarregandoDesempenho(true);

      const turmaId = encodeURIComponent(vinculoSelecionado.turma_id);
      const disciplinaId = encodeURIComponent(vinculoSelecionado.disciplina_id);

      const resposta = await fetch(
        `${API_URL}/professores/desempenho?turma_id=${turmaId}&disciplina_id=${disciplinaId}`,
        {
          headers: {
            Authorization: `Bearer ${auth?.token}`,
            "Content-Type": "application/json",
          },
        },
      );

      const respostaJson = await lerResposta(resposta);

      if (!resposta.ok) {
        throw new Error(
          respostaJson.erro || "Não foi possível carregar o desempenho.",
        );
      }

      setDados(respostaJson);
    } catch (e) {
      setErro(e.message);
      setDados(null);
    } finally {
      setCarregandoDesempenho(false);
    }
  }, [
    auth?.token,
    vinculoSelecionado?.turma_id,
    vinculoSelecionado?.disciplina_id,
  ]);

  useEffect(() => {
    carregarDesempenho();
  }, [carregarDesempenho]);

  function abrirDesempenhoAluno(alunoId) {
    if (!vinculoSelecionado) return;

    navigation.navigate("AlunoDesempenho", {
      alunoId: Number(alunoId),
      turmaId: Number(vinculoSelecionado.turma_id),
      disciplinaId: Number(vinculoSelecionado.disciplina_id),
    });
  }

  const alunos = dados?.alunos || [];
  const resumo = dados?.resumo || {};

  if (carregandoVinculos) {
    return (
      <View style={styles.centralizado}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.textoCarregando}>Carregando suas turmas...</Text>
      </View>
    );
  }

  if (erro && !vinculos.length) {
    return (
      <View style={styles.centralizado}>
        <Ionicons name="alert-circle-outline" size={44} color="#D9534F" />
        <Text style={styles.textoErro}>{erro}</Text>

        <TouchableOpacity style={styles.botaoPrincipal} onPress={carregarVinculos}>
          <Text style={styles.textoBotaoPrincipal}>Tentar novamente</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!vinculos.length) {
    return (
      <View style={styles.centralizado}>
        <Ionicons name="school-outline" size={48} color={colors.primary} />
        <Text style={styles.textoVazio}>
          Nenhuma turma vinculada ao seu perfil.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.conteudo}
    >
      <Text style={styles.titulo}>Desempenho</Text>
      <Text style={styles.subtitulo}>
        Frequência e médias dos alunos por turma e disciplina.
      </Text>

      <Text style={styles.rotulo}>Turma e disciplina</Text>

      {vinculos.map((item) => {
        const selecionado =
          Number(item.turma_id) === Number(vinculoSelecionado?.turma_id) &&
          Number(item.disciplina_id) ===
          Number(vinculoSelecionado?.disciplina_id);

        return (
          <TouchableOpacity
            key={`${item.turma_id}-${item.disciplina_id}`}
            style={[
              styles.opcaoTurma,
              selecionado && styles.opcaoTurmaSelecionada,
            ]}
            onPress={() => setVinculoSelecionado(item)}
            activeOpacity={0.75}
          >
            <View style={styles.iconeTurma}>
              <Ionicons
                name="people-outline"
                size={22}
                color={colors.primary}
              />
            </View>

            <View style={styles.infoTurma}>
              <Text style={styles.nomeTurma}>
                {item.ano}º Ano {item.letra}
              </Text>
              <Text style={styles.nomeDisciplina}>{item.disciplina}</Text>
            </View>

            {selecionado && (
              <Ionicons
                name="checkmark-circle"
                size={23}
                color={colors.primary}
              />
            )}
          </TouchableOpacity>
        );
      })}

      {carregandoDesempenho ? (
        <View style={styles.carregandoDesempenho}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.textoCarregando}>
            Carregando desempenho...
          </Text>
        </View>
      ) : erro ? (
        <View style={styles.cardErro}>
          <Text style={styles.textoErro}>{erro}</Text>
          <TouchableOpacity onPress={carregarDesempenho}>
            <Text style={styles.linkTentarNovamente}>Tentar novamente</Text>
          </TouchableOpacity>
        </View>
      ) : dados ? (
        <>
          <Text style={styles.tituloSecao}>Resumo da turma</Text>

          <View style={styles.gradeResumo}>
            <View style={styles.cardResumo}>
              <Text style={styles.valorResumo}>
                {resumo.total_alunos ?? 0}
              </Text>
              <Text style={styles.rotuloResumo}>Alunos</Text>
            </View>

            <View style={styles.cardResumo}>
              <Text style={styles.valorResumo}>
                {resumo.media_turma == null
                  ? "—"
                  : Number(resumo.media_turma).toFixed(1)}
              </Text>
              <Text style={styles.rotuloResumo}>Média da turma</Text>
            </View>

            <View style={styles.cardResumo}>
              <Text style={[styles.valorResumo, styles.valorAlerta]}>
                {resumo.alunos_abaixo_frequencia ?? 0}
              </Text>
              <Text style={styles.rotuloResumo}>Abaixo de 75%</Text>
            </View>

            <View style={styles.cardResumo}>
              <Text style={[styles.valorResumo, styles.valorAlerta]}>
                {resumo.alunos_abaixo_media ?? 0}
              </Text>
              <Text style={styles.rotuloResumo}>Média abaixo de 6</Text>
            </View>
          </View>

          <Text style={styles.tituloSecao}>Alunos</Text>
          <Text style={styles.instrucao}>
            Toque em um aluno para ver as notas por bimestre e o detalhamento
            da frequência.
          </Text>

          {alunos.length === 0 ? (
            <Text style={styles.textoVazio}>
              Não há alunos cadastrados nesta turma.
            </Text>
          ) : (
            alunos.map((aluno) => {
              const frequenciaBaixa =
                aluno.situacao_frequencia === "ABAIXO_DO_MINIMO";

              const notaBaixaFinal = aluno.atencao_final === true;
              const mostrarAtencao = frequenciaBaixa || notaBaixaFinal;

              return (
                <TouchableOpacity
                  key={String(aluno.aluno_id)}
                  style={styles.cardAluno}
                  onPress={() => abrirDesempenhoAluno(aluno.aluno_id)}
                  activeOpacity={0.75}
                >
                  <View style={styles.avatar}>
                    <Ionicons
                      name="person-outline"
                      size={22}
                      color={colors.primary}
                    />
                  </View>

                  <View style={styles.infoAluno}>
                    <Text style={styles.nomeAluno}>{aluno.nome_completo}</Text>
                    <Text style={styles.detalheAluno}>
                      Matrícula: {aluno.matricula || "—"}
                    </Text>
                    <Text style={styles.detalheAluno}>
                      Média:{" "}
                      <Text style={{ color: corDaMedia(aluno.media), fontWeight: "bold" }}>
                        {aluno.media == null
                          ? "Sem notas"
                          : Number(aluno.media).toFixed(1)}
                      </Text>
                    </Text>
                    <Text style={styles.detalheAluno}>
                      Frequência:{" "}
                      {aluno.percentual == null
                        ? "Sem registros"
                        : `${Number(aluno.percentual).toFixed(0)}%`}
                      {"  "}·{"  "}
                      Faltas: {aluno.faltas}
                    </Text>
                  </View>

                  <View style={styles.ladoDireito}>
                    <Text
                      style={[
                        styles.etiquetaFrequencia,
                        mostrarAtencao && styles.etiquetaAlerta,
                      ]}
                    >
                      {mostrarAtencao ? "Atenção" : "Ver"}
                    </Text>
                    <Ionicons
                      name="chevron-forward"
                      size={21}
                      color={colors.primary}
                    />
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  conteudo: {
    padding: 20,
    paddingBottom: 36,
  },
  centralizado: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.background,
    padding: 24,
  },
  titulo: {
    color: colors.primary,
    fontSize: 26,
    fontWeight: "bold",
    marginBottom: 6,
  },
  subtitulo: {
    color: colors.text,
    fontSize: 14,
    marginBottom: 18,
  },
  rotulo: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "bold",
    marginBottom: 8,
  },
  opcaoTurma: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card || "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E1E5EB",
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  opcaoTurmaSelecionada: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  iconeTurma: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#E8F0FA",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 11,
  },
  infoTurma: {
    flex: 1,
  },
  nomeTurma: {
    color: colors.text,
    fontWeight: "bold",
    fontSize: 15,
  },
  nomeDisciplina: {
    color: colors.text,
    fontSize: 13,
    marginTop: 3,
  },
  tituloSecao: {
    color: colors.primary,
    fontSize: 19,
    fontWeight: "bold",
    marginTop: 18,
    marginBottom: 10,
  },
  gradeResumo: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  cardResumo: {
    width: "48%",
    flexGrow: 1,
    backgroundColor: colors.card || "#FFFFFF",
    borderRadius: 12,
    padding: 14,
    elevation: 2,
  },
  valorResumo: {
    color: colors.primary,
    fontSize: 24,
    fontWeight: "bold",
  },
  valorAlerta: {
    color: "#D9534F",
  },
  rotuloResumo: {
    color: colors.text,
    fontSize: 12,
    marginTop: 4,
  },
  instrucao: {
    color: colors.text,
    fontSize: 13,
    marginBottom: 10,
  },
  cardAluno: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card || "#FFFFFF",
    borderRadius: 12,
    padding: 13,
    marginBottom: 10,
    elevation: 2,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#E8F0FA",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 11,
  },
  infoAluno: {
    flex: 1,
  },
  nomeAluno: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "bold",
  },
  detalheAluno: {
    color: colors.text,
    fontSize: 12,
    marginTop: 3,
  },
  ladoDireito: {
    alignItems: "center",
    marginLeft: 6,
  },
  etiquetaFrequencia: {
    color: "#238636",
    fontSize: 11,
    fontWeight: "bold",
    marginBottom: 3,
  },
  etiquetaAlerta: {
    color: "#D9534F",
  },
  carregandoDesempenho: {
    alignItems: "center",
    padding: 28,
  },
  textoCarregando: {
    color: colors.text,
    marginTop: 10,
  },
  textoErro: {
    color: colors.text,
    textAlign: "center",
    marginTop: 12,
    marginBottom: 12,
  },
  cardErro: {
    backgroundColor: colors.card || "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginTop: 18,
    alignItems: "center",
  },
  linkTentarNovamente: {
    color: colors.primary,
    fontWeight: "bold",
    padding: 8,
  },
  textoVazio: {
    color: colors.text,
    textAlign: "center",
    marginTop: 18,
  },
  botaoPrincipal: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 20,
    marginTop: 8,
  },
  textoBotaoPrincipal: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
});