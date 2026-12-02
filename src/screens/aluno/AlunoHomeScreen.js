import React, { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View, Alert, } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../../theme/colors";
import { API_URL } from "../../config/api";
import { useAuth } from "../../context/AuthContext";

function corDaMedia(media) {
  if (media == null) return "#6B7280";
  return Number(media) < 6 ? "#D9534F" : "#238636";
}

export default function AlunoHomeScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { auth, sair } = useAuth();

  const [aluno, setAluno] = useState(auth?.usuario || null);
  const [disciplinas, setDisciplinas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const carregarDisciplinas = useCallback(async () => {
    try {
      setCarregando(true);
      setErro("");

      const resposta = await fetch(`${API_URL}/alunos/minhas-disciplinas`, {
        headers: {
          Authorization: `Bearer ${auth?.token}`,
          "Content-Type": "application/json",
        },
      });

      const texto = await resposta.text();
      let dados = {};

      try {
        dados = texto ? JSON.parse(texto) : {};
      } catch {
        throw new Error(
          `A API respondeu em formato inesperado (HTTP ${resposta.status}).`,
        );
      }

      if (!resposta.ok) {
        throw new Error(dados.erro || "Não foi possível carregar as disciplinas.");
      }

      setAluno(dados.aluno || auth?.usuario || null);
      setDisciplinas(
        Array.isArray(dados.disciplinas) ? dados.disciplinas : [],
      );
    } catch (e) {
      setErro(e.message || "Não foi possível carregar as disciplinas.");
    } finally {
      setCarregando(false);
    }
  }, [auth?.token, auth?.usuario]);

  useFocusEffect(
    useCallback(() => {
      carregarDisciplinas();
    }, [carregarDisciplinas]),
  );

  function confirmarSolicitacao(disciplina) {
    Alert.alert(
      "Solicitar conselho de classe?",
      `O pedido de ${disciplina.disciplina} será enviado à coordenação.`,
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Solicitar", onPress: () => enviarSolicitacao(disciplina) },
      ],
    );
  }

  async function enviarSolicitacao(disciplina) {
    try {
      const resposta = await fetch(
        `${API_URL}/alunos/minhas-disciplinas/${disciplina.disciplina_id}/solicitar-conselho`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${auth?.token}`,
            "Content-Type": "application/json",
          },
        },
      );

      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(dados.erro || "Não foi possível solicitar.");
      }

      Alert.alert("Pronto", "Conselho de classe solicitado.");
      carregarDisciplinas();
    } catch (e) {
      Alert.alert("Não foi possível solicitar", e.message);
    }
  }

  function confirmarCancelamento(disciplina) {
    Alert.alert(
      "Cancelar pedido?",
      `O pedido de conselho de ${disciplina.disciplina} será retirado.`,
      [
        { text: "Manter pedido", style: "cancel" },
        { text: "Cancelar pedido", style: "destructive", onPress: () => cancelarPedido(disciplina) },
      ],
    );
  }

  async function cancelarPedido(disciplina) {
    try {
      const resposta = await fetch(
        `${API_URL}/alunos/minhas-disciplinas/${disciplina.disciplina_id}/solicitar-conselho`,
        { method: "DELETE", headers: { Authorization: `Bearer ${auth?.token}` } },
      );
      const dados = await resposta.json();

      if (!resposta.ok) throw new Error(dados.erro || "Não foi possível cancelar.");

      carregarDisciplinas();
    } catch (e) {
      Alert.alert("Não foi possível cancelar", e.message);
    }
  }

  function abrirDesempenho(disciplina) {
    navigation.navigate("AlunoDesempenho", {
      disciplinaId: disciplina.disciplina_id,
    });
  }

  function renderDisciplina({ item }) {
    const frequenciaBaixa = item.situacao_frequencia === "ABAIXO_DO_MINIMO";
    const media =
      item.media == null ? "—" : Number(item.media).toFixed(1);
    const percentual =
      item.percentual == null ? "—" : `${Number(item.percentual).toFixed(0)}%`;
    const reprovado = item.reprovado_frequencia || item.reprovado_nota;
    let motivoTexto = "Reprovado por nota";
    if (item.reprovado_frequencia && item.reprovado_nota) {
      motivoTexto = "Reprovado por frequência e nota";
    } else if (item.reprovado_frequencia) {
      motivoTexto = "Reprovado por frequência";
    }

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.75}
        onPress={() => abrirDesempenho(item)}
        accessibilityRole="button"
        accessibilityLabel={`Abrir desempenho de ${item.disciplina}`}
      >
        <View style={styles.cabecalhoCard}>
          <View style={styles.iconeDisciplina}>
            <Ionicons
              name="book-outline"
              size={23}
              color={colors.primary}
            />
          </View>

          <View style={styles.infoDisciplina}>
            <Text style={styles.nomeDisciplina}>{item.disciplina}</Text>
            <Text style={styles.turma}>
              {item.turma_ano}º Ano {item.turma_letra}
            </Text>
          </View>

          <Ionicons
            name="chevron-forward"
            size={22}
            color={colors.primary}
          />
        </View>

        <View style={styles.linhaResumo}>
          <View style={styles.blocoResumo}>
            <Text style={styles.rotuloResumo}>Média atual</Text>
            <Text style={[styles.valorResumo, { color: corDaMedia(item.media) }]}>
              {media}
            </Text>
          </View>

          <View style={styles.divisor} />

          <View style={styles.blocoResumo}>
            <Text style={styles.rotuloResumo}>Frequência</Text>
            <Text
              style={[
                styles.valorResumo,
                frequenciaBaixa && styles.valorAlerta,
              ]}
            >
              {percentual}
            </Text>
          </View>
        </View>

        {frequenciaBaixa ? (
          <View style={styles.avisoFrequencia}>
            <Ionicons name="alert-circle" size={17} color="#D9534F" />
            <Text style={styles.textoAviso}>
              Frequência abaixo do mínimo de 75%
            </Text>
          </View>
        ) : null}

        {reprovado ? (
          <View style={styles.avisoReprovado}>
            <View style={styles.textoReprovadoBox}>
              <Ionicons name="alert-circle" size={17} color="#D9534F" />
              <Text style={styles.textoAviso}>{motivoTexto}</Text>
            </View>

            {item.conselho_status ? (
              <View style={{ gap: 8 }}>
                <Text style={styles.statusConselho}>
                  Conselho:{" "}
                  {item.conselho_status === "PENDENTE"
                    ? "solicitado"
                    : item.conselho_status === "APROVADO"
                      ? "aprovado"
                      : "não aprovado"}
                </Text>

                {item.conselho_status === "PENDENTE" ? (
                  <TouchableOpacity
                    style={styles.botaoCancelarConselho}
                    onPress={() => confirmarCancelamento(item)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.textoBotaoCancelarConselho}>Cancelar pedido</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : (
              <TouchableOpacity
                style={styles.botaoConselho}
                onPress={() => confirmarSolicitacao(item)}
                activeOpacity={0.8}
              >
                <Text style={styles.textoBotaoConselho}>Solicitar conselho</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : null}

        <Text style={styles.dica}>Toque para ver notas e frequência detalhadas</Text>
      </TouchableOpacity>
    );
  }

  if (carregando && disciplinas.length === 0) {
    return (
      <View style={[styles.centralizado, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.textoCarregando}>Carregando suas disciplinas...</Text>
      </View>
    );
  }

  if (erro && disciplinas.length === 0) {
    return (
      <View style={[styles.centralizado, { paddingTop: insets.top }]}>
        <Ionicons name="alert-circle-outline" size={48} color="#D9534F" />
        <Text style={styles.textoErro}>{erro}</Text>

        <TouchableOpacity style={styles.botaoTentar} onPress={carregarDisciplinas}>
          <Text style={styles.textoBotaoTentar}>Tentar novamente</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={disciplinas}
        keyExtractor={(item) => String(item.disciplina_id)}
        renderItem={renderDisciplina}
        contentContainerStyle={[
          styles.conteudo,
          { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 24 },
          disciplinas.length === 0 && styles.listaVazia,
        ]}
        refreshControl={
          <RefreshControl
            refreshing={carregando}
            onRefresh={carregarDisciplinas}
            colors={[colors.primary]}
          />
        }
        ListHeaderComponent={
          <View style={styles.cabecalho}>
            <Text style={styles.titulo}>
              Olá, {aluno?.nome_completo?.split(" ")[0] || "aluno"}!
            </Text>
            <Text style={styles.subtitulo}>
              Suas disciplinas e seu desempenho
            </Text>
            <Text style={styles.matricula}>
              Matrícula: {aluno?.matricula || "—"}
            </Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.vazio}>
            <Ionicons
              name="book-outline"
              size={44}
              color={colors.primary}
            />
            <Text style={styles.textoVazio}>
              Ainda não há disciplinas vinculadas à sua turma.
            </Text>
          </View>
        }
        ListFooterComponent={
          <TouchableOpacity
            style={styles.botaoSair}
            onPress={sair}
            activeOpacity={0.75}
          >
            <Ionicons name="log-out-outline" size={19} color="#D9534F" />
            <Text style={styles.textoSair}>Sair da conta</Text>
          </TouchableOpacity>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  conteudo: {
    paddingHorizontal: 20,
  },
  listaVazia: {
    flexGrow: 1,
  },
  centralizado: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.background,
    padding: 24,
  },
  textoCarregando: {
    marginTop: 10,
    color: colors.text,
  },
  textoErro: {
    color: colors.text,
    textAlign: "center",
    marginTop: 12,
  },
  botaoTentar: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginTop: 16,
  },
  textoBotaoTentar: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  cabecalho: {
    marginBottom: 18,
  },
  titulo: {
    color: colors.primary,
    fontSize: 26,
    fontWeight: "bold",
  },
  subtitulo: {
    color: colors.text,
    fontSize: 15,
    marginTop: 5,
  },
  matricula: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 6,
  },
  card: {
    backgroundColor: colors.card || "#FFFFFF",
    borderRadius: 14,
    padding: 15,
    marginBottom: 12,
    elevation: 2,
  },
  cabecalhoCard: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconeDisciplina: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#E8F0FA",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  infoDisciplina: {
    flex: 1,
  },
  nomeDisciplina: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "bold",
  },
  turma: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 3,
  },
  linhaResumo: {
    flexDirection: "row",
    marginTop: 15,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  blocoResumo: {
    flex: 1,
  },
  divisor: {
    width: 1,
    backgroundColor: "#E5E7EB",
    marginHorizontal: 12,
  },
  rotuloResumo: {
    color: colors.textMuted,
    fontSize: 12,
  },
  valorResumo: {
    fontSize: 21,
    fontWeight: "bold",
    marginTop: 3,
  },
  valorAlerta: {
    color: "#D9534F",
  },
  avisoFrequencia: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FDEDED",
    borderRadius: 8,
    padding: 9,
    marginTop: 12,
  },
  textoAviso: {
    color: "#B42318",
    fontSize: 12,
    fontWeight: "600",
    marginLeft: 6,
    flex: 1,
  },
  dica: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 12,
  },
  vazio: {
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 34,
  },
  textoVazio: {
    color: colors.text,
    textAlign: "center",
    marginTop: 12,
  },
  botaoSair: {
    flexDirection: "row",
    alignSelf: "center",
    alignItems: "center",
    gap: 7,
    paddingVertical: 14,
    marginTop: 4,
  },
  textoSair: {
    color: "#D9534F",
    fontWeight: "bold",
  },
  avisoReprovado: {
    backgroundColor: "#FDEDED",
    borderRadius: 8,
    padding: 10,
    marginTop: 12,
    gap: 8,
  },
  textoReprovadoBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  botaoConselho: {
    backgroundColor: "#D9534F",
    borderRadius: 8,
    paddingVertical: 9,
    alignItems: "center",
  },
  textoBotaoConselho: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 13,
  },
  statusConselho: {
    color: "#B42318",
    fontWeight: "bold",
    fontSize: 13,
  },
    botaoCancelarConselho: {
    borderWidth: 1,
    borderColor: "#D9534F",
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: "center",
  },
  textoBotaoCancelarConselho: {
    color: "#D9534F",
    fontWeight: "bold",
    fontSize: 13,
  },
});